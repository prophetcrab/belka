"""导入星区结构化数据到 SQLite"""
import json, sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from app import create_app
from app.config import SEED_DIR, MAP_DIR
from app.database import get_db
from scripts.region_borders import load_region_borders, load_district_counts


def main():
    seed = json.loads((SEED_DIR / 'regions.json').read_text(encoding='utf-8'))
    outlines = load_region_borders()
    regions = json.loads((MAP_DIR / 'regions.json').read_text(encoding='utf-8'))
    WANGTING = seed['wangting']
    names = {int(i): name for i, name in seed['districtNames'].items()}
    app = create_app()
    with app.app_context():
        db = get_db()

        # 王庭星区结构化数据（upsert）
        db.execute('''INSERT INTO star_region (region_id, name, subtitle, description, stats, sections, vertices)
            VALUES (?,?,?,?,?,?,?)
            ON CONFLICT(region_id) DO UPDATE SET
            name=excluded.name, subtitle=excluded.subtitle, description=excluded.description,
            stats=excluded.stats, sections=excluded.sections, vertices=excluded.vertices,
            updated_at=datetime('now')''', (
            WANGTING['region_id'], WANGTING['name'], WANGTING['subtitle'],
            WANGTING['description'], json.dumps(WANGTING['stats'], ensure_ascii=False),
            json.dumps(WANGTING['sections'], ensure_ascii=False),
            json.dumps(outlines['wangting'], ensure_ascii=False),
        ))

        # 其余星区只有 vertices
        for rid, r in regions.items():
            if rid == 'wangting': continue
            db.execute('''INSERT INTO star_region (region_id, name, vertices) VALUES (?,?,?)
                ON CONFLICT(region_id) DO UPDATE SET name=excluded.name, vertices=excluded.vertices,
                updated_at=datetime('now')''', (rid, r['name'], json.dumps(outlines[rid], ensure_ascii=False)))

        # 空库首次导入与 v29/v30 的空间块编号一致，已有的航区名称和资料不覆盖。
        for rid, count in load_district_counts().items():
            labels = names if rid == 'wangting' else {}
            db.executemany('INSERT OR IGNORE INTO district (region_id, name, drawn, vertices, cell_index) VALUES (?,?,0,?,?)',
                           [(rid, labels.get(i, f'航区 {i+1:03d}'), '[]', i) for i in range(count)])
            stat = [{'label': '航区', 'value': str(count), 'detail': {'type': 'sidebar'}}]
            db.execute("UPDATE star_region SET stats=? WHERE region_id=? AND coalesce(stats,'') IN ('','[]')",
                       (json.dumps(stat, ensure_ascii=False), rid))

        # 默认国家（不存在才插入）
        for nation in seed['nations']:
            db.execute('INSERT OR IGNORE INTO nation (nation_id, name, vertices, color) VALUES (?,?,?,?)',
                       (nation['nation_id'], nation['name'], json.dumps(nation['vertices']), nation['color']))
        # 将现有星区关联到默认国家
        for rid in regions:
            db.execute("UPDATE star_region SET nation_id='belka' WHERE region_id=? AND nation_id=''", (rid,))

        db.commit()
        print(f'Done: 1 structured region + {len(regions)-1} geometry regions + districts + nations')


if __name__ == '__main__':
    main()
