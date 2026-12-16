"""航区数据模型。"""
import json

from app.database import get_db
from ._helpers import row_to_dict


class DistrictConflict(ValueError):
    pass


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


def _update_district(db, region_id, previous_name, name, fields):
    """原位修改航区。世界按星区和航区名关联，改名时一起迁移。"""
    if previous_name != name:
        target = (region_id, name)
        if db.execute("SELECT 1 FROM district WHERE region_id=? AND name=?", target).fetchone():
            raise DistrictConflict('该星区已有同名航区')
        if db.execute("SELECT 1 FROM world WHERE region_id=? AND owner_type='district' AND owner_name=?",
                      target).fetchone():
            raise DistrictConflict('新名称已关联其他世界，请更换航区名称')

    changes = {'name': name, **fields}
    assignments = ', '.join(f'{column}=?' for column in changes)
    result = db.execute(f"""UPDATE district SET {assignments}, updated_at=datetime('now')
                            WHERE region_id=? AND name=?""",
                        (*changes.values(), region_id, previous_name))
    if not result.rowcount:
        raise DistrictConflict('原航区已被改名或删除，请刷新后重试')
    if previous_name != name:
        db.execute("""UPDATE world SET owner_name=?, updated_at=datetime('now')
                      WHERE region_id=? AND owner_type='district' AND owner_name=?""",
                   (name, region_id, previous_name))


def district_save(region_id: str, name: str, drawn: bool | None, vertices: list | None,
                  capital: str | None = None, inner_worlds: str | None = None,
                  outer_worlds: str | None = None, inhabited_worlds: str | None = None,
                  other_worlds: str | None = None, population: str | None = None,
                  description: str | None = None, previous_name: str | None = None):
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
    if previous_name is not None:
        with db:
            db.execute('BEGIN IMMEDIATE')
            _update_district(db, region_id, previous_name, name, supplied)
        return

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
