"""星区 数据模型"""
import json
from app.database import get_db
from ._helpers import row_to_dict
from .world import clear_world_cities


def region_get_all():
    db = get_db()
    rows = db.execute("SELECT * FROM star_region ORDER BY id").fetchall()
    return [row_to_dict(r) for r in rows]

def region_get(region_id: str):
    db = get_db()
    row = db.execute("SELECT * FROM star_region WHERE region_id = ?", (region_id,)).fetchone()
    return row_to_dict(row) if row else None

def region_get_by_nation(nation_id: str):
    db = get_db()
    rows = db.execute("SELECT * FROM star_region WHERE nation_id = ? ORDER BY id", (nation_id,)).fetchall()
    return [row_to_dict(r) for r in rows]

def region_save(region_id: str, name: str = None, vertices: list = None, subtitle: str = None,
                description: str = None, stats: list = None, sections: list = None,
                nation_id: str = None, color: str = None):
    """更新或新建星区。name / vertices 等参数为 None 时表示「不修改该字段」，
    便于前端只提交部分字段（如仅更新顶点）而不误清空其它数据。"""
    db = get_db()
    existing = db.execute("SELECT id FROM star_region WHERE region_id = ?", (region_id,)).fetchone()
    if existing:
        sets = ["updated_at=datetime('now')"]
        params: list = []
        if name is not None:
            sets.append("name=?"); params.append(name)
        if vertices is not None:
            sets.append("vertices=?"); params.append(json.dumps(vertices, ensure_ascii=False))
        if subtitle is not None:
            sets.append("subtitle=?"); params.append(subtitle)
        if description is not None:
            sets.append("description=?"); params.append(description)
        if stats is not None:
            sets.append("stats=?"); params.append(json.dumps(stats, ensure_ascii=False))
        if sections is not None:
            sets.append("sections=?"); params.append(json.dumps(sections, ensure_ascii=False))
        if nation_id is not None:
            sets.append("nation_id=?"); params.append(nation_id)
        if color is not None:
            sets.append("color=?"); params.append(color)
        params.append(region_id)
        db.execute(f"UPDATE star_region SET {', '.join(sets)} WHERE region_id=?", params)
    else:
        db.execute("""INSERT INTO star_region
            (region_id, name, subtitle, description, stats, sections, vertices, nation_id, color)
            VALUES (?,?,?,?,?,?,?,?,?)""",
            (region_id, name or region_id, subtitle or '', description or '',
             json.dumps(stats or [], ensure_ascii=False),
             json.dumps(sections or [], ensure_ascii=False),
             json.dumps(vertices or [], ensure_ascii=False),
             nation_id or '', color or ''))
    db.commit()


def region_delete(region_id: str):
    with get_db() as db:
        db.execute('BEGIN IMMEDIATE')
        for row in db.execute("SELECT id FROM world WHERE region_id=?", (region_id,)):
            clear_world_cities(db, row['id'])
        db.execute("DELETE FROM star_region WHERE region_id=?", (region_id,))
