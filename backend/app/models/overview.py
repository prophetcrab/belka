"""综览数据模型"""
from app.database import get_db


def get_all():
    """获取所有综览条目"""
    db = get_db()
    rows = db.execute(
        "SELECT * FROM overview ORDER BY id ASC"
    ).fetchall()
    return [dict(row) for row in rows]


def get_by_id(overview_id: int):
    """按 ID 获取单条综览"""
    db = get_db()
    row = db.execute(
        "SELECT * FROM overview WHERE id = ?", (overview_id,)
    ).fetchone()
    return dict(row) if row else None


def create(title: str, content: str = None):
    """新建综览条目"""
    db = get_db()
    cursor = db.execute(
        "INSERT INTO overview (title, content) VALUES (?, ?)",
        (title, content)
    )
    db.commit()
    return cursor.lastrowid


def update(overview_id: int, title: str = None, content: str = None):
    """更新综览条目"""
    db = get_db()
    fields = []
    values = []
    if title is not None:
        fields.append("title = ?")
        values.append(title)
    if content is not None:
        fields.append("content = ?")
        values.append(content)
    if not fields:
        return False
    fields.append("updated_at = datetime('now')")
    values.append(overview_id)
    db.execute(
        f"UPDATE overview SET {', '.join(fields)} WHERE id = ?",
        values
    )
    db.commit()
    return True


def delete(overview_id: int):
    """删除综览条目"""
    db = get_db()
    db.execute("DELETE FROM overview WHERE id = ?", (overview_id,))
    db.commit()
