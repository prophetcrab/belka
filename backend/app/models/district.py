"""航区 数据模型"""
import json
from app.database import get_db
from ._helpers import row_to_dict


def district_get_by_region(region_id: str):
    """获取某个星区下的所有航区"""
    db = get_db()
    rows = db.execute("SELECT * FROM district WHERE region_id = ? ORDER BY cell_index, id", (region_id,)).fetchall()
    return [row_to_dict(r) for r in rows]

def district_get_all(drawn_only=False):
    """获取所有航区（按 region_id 分组）"""
    db = get_db()
    if drawn_only:
        # 平面图层无需读取三维空间块或文字档案。
        rows = db.execute("""SELECT region_id, name, drawn, vertices FROM district
                             WHERE drawn=1 AND cell_index IS NULL ORDER BY id""").fetchall()
    else:
        rows = db.execute("SELECT * FROM district ORDER BY cell_index, id").fetchall()
    result = {}
    for r in rows:
        d = row_to_dict(r)
        result.setdefault(d['region_id'], []).append(d)
    return result


def has_spatial_districts(region_id: str) -> bool:
    return get_db().execute(
        "SELECT 1 FROM district WHERE region_id=? AND cell_index IS NOT NULL LIMIT 1", (region_id,),
    ).fetchone() is not None


def has_cell(region_id: str, name: str) -> bool:
    return get_db().execute(
        "SELECT 1 FROM district WHERE region_id=? AND name=? AND cell_index IS NOT NULL",
        (region_id, name),
    ).fetchone() is not None

def district_save(region_id: str, name: str, drawn: bool | None, vertices: list | None,
                  capital: str = None, inner_worlds: str = None,
                  outer_worlds: str = None, inhabited_worlds: str = None,
                  other_worlds: str = None, population: str = None,
                  description: str = None):
    """创建或更新航区"""
    db = get_db()
    # 新建时补齐默认几何，更新时只写入实际提交的字段。
    values = {
        'drawn': int(drawn) if drawn is not None else None,
        'vertices': json.dumps(vertices) if vertices is not None else None,
        'capital': capital, 'inner_worlds': inner_worlds, 'outer_worlds': outer_worlds,
        'inhabited_worlds': inhabited_worlds, 'other_worlds': other_worlds,
        'population': population, 'description': description,
    }
    supplied = {key: value for key, value in values.items() if value is not None}
    insert = {'region_id': region_id, 'name': name, 'drawn': 0, 'vertices': '[]', **supplied}
    updates = [f'{key}=excluded.{key}' for key in supplied]
    updates.append("updated_at=datetime('now')")
    db.execute(f"""INSERT INTO district ({', '.join(insert)})
                   VALUES ({', '.join('?' for _ in insert)})
                   ON CONFLICT(region_id, name) DO UPDATE SET {', '.join(updates)}""",
               list(insert.values()))
    db.commit()

def district_delete(region_id: str, name: str):
    """删除航区"""
    db = get_db()
    db.execute("DELETE FROM district WHERE region_id=? AND name=?", (region_id, name))
    db.commit()
