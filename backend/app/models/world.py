"""世界观设定数据模型"""
from app.database import get_db


def get_all():
    """获取所有世界观设定，按分类和排序排列"""
    db = get_db()
    rows = db.execute(
        "SELECT * FROM world_setting ORDER BY category, sort_order"
    ).fetchall()
    return [dict(row) for row in rows]


def get_by_category(category: str):
    """按分类获取"""
    db = get_db()
    rows = db.execute(
        "SELECT * FROM world_setting WHERE category = ? ORDER BY sort_order",
        (category,)
    ).fetchall()
    return [dict(row) for row in rows]
