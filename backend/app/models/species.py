"""帝国物种数据模型"""
from app.database import get_db


def get_all(category: str = None):
    """获取物种条目，可按分类过滤"""
    db = get_db()
    if category:
        rows = db.execute(
            "SELECT * FROM species WHERE category = ? ORDER BY id ASC",
            (category,)
        ).fetchall()
    else:
        rows = db.execute(
            "SELECT * FROM species ORDER BY id ASC"
        ).fetchall()
    return [dict(row) for row in rows]


def get_by_id(species_id: int):
    """按 ID 获取单条物种"""
    db = get_db()
    row = db.execute(
        "SELECT * FROM species WHERE id = ?", (species_id,)
    ).fetchone()
    return dict(row) if row else None


def create(title: str, content: str = None, category: str = '', data: str = None):
    """新建物种条目（data 为可选的结构化展示 JSON：{stats, sections}）"""
    db = get_db()
    cursor = db.execute(
        "INSERT INTO species (title, content, category, data) VALUES (?, ?, ?, ?)",
        (title, content, category, data)
    )
    db.commit()
    return cursor.lastrowid


def update(species_id: int, title: str = None, content: str = None, category: str = None, data: str = None):
    """更新物种条目"""
    db = get_db()
    fields = []
    values = []
    if title is not None:
        fields.append("title = ?")
        values.append(title)
    if content is not None:
        fields.append("content = ?")
        values.append(content)
    if category is not None:
        fields.append("category = ?")
        values.append(category)
    if data is not None:
        fields.append("data = ?")
        values.append(data)
    if not fields:
        return False
    fields.append("updated_at = datetime('now')")
    values.append(species_id)
    db.execute(
        f"UPDATE species SET {', '.join(fields)} WHERE id = ?",
        values
    )
    db.commit()
    return True


def delete(species_id: int):
    """删除物种条目"""
    db = get_db()
    db.execute("DELETE FROM species WHERE id = ?", (species_id,))
    db.commit()
