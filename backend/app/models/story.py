"""故事数据模型（占位，后续扩展）"""
from app.database import get_db


def get_all():
    db = get_db()
    rows = db.execute("SELECT * FROM story ORDER BY sort_order").fetchall()
    return [dict(row) for row in rows]


def get_by_id(story_id: int):
    db = get_db()
    row = db.execute("SELECT * FROM story WHERE id = ?", (story_id,)).fetchone()
    return dict(row) if row else None
