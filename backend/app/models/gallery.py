"""画廊数据模型（占位，后续扩展）"""
from app.database import get_db


def get_all():
    db = get_db()
    rows = db.execute("SELECT * FROM gallery ORDER BY sort_order").fetchall()
    return [dict(row) for row in rows]


def get_by_character(character_id: int):
    db = get_db()
    rows = db.execute(
        "SELECT * FROM gallery WHERE character_id = ? ORDER BY sort_order",
        (character_id,)
    ).fetchall()
    return [dict(row) for row in rows]
