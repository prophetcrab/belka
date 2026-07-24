"""角色数据模型"""
from app.database import get_db


def get_all():
    """获取所有角色"""
    db = get_db()
    rows = db.execute("SELECT * FROM character ORDER BY created_at DESC").fetchall()
    return [dict(row) for row in rows]


def get_by_id(character_id: int):
    """获取单个角色"""
    db = get_db()
    row = db.execute("SELECT * FROM character WHERE id = ?", (character_id,)).fetchone()
    return dict(row) if row else None


def get_relations(character_id: int):
    """获取角色的所有关系"""
    db = get_db()
    rows = db.execute("""
        SELECT cr.*, c_a.name AS name_a, c_b.name AS name_b
        FROM character_relation cr
        JOIN character c_a ON cr.character_id_a = c_a.id
        JOIN character c_b ON cr.character_id_b = c_b.id
        WHERE cr.character_id_a = ? OR cr.character_id_b = ?
    """, (character_id, character_id)).fetchall()
    return [dict(row) for row in rows]
