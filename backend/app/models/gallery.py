"""画廊作品数据模型"""
from app.database import get_db


def get_all(category: str = None):
    db = get_db()
    if category:
        rows = db.execute(
            "SELECT * FROM gallery WHERE category = ? ORDER BY sort, id ASC", (category,)
        ).fetchall()
    else:
        rows = db.execute("SELECT * FROM gallery ORDER BY sort, id ASC").fetchall()
    return [dict(r) for r in rows]


def get_by_id(item_id: int):
    db = get_db()
    row = db.execute("SELECT * FROM gallery WHERE id = ?", (item_id,)).fetchone()
    return dict(row) if row else None


def categories():
    db = get_db()
    rows = db.execute(
        "SELECT category, COUNT(*) AS count FROM gallery WHERE category != '' GROUP BY category ORDER BY MIN(sort), MIN(id)"
    ).fetchall()
    return [{'name': r['category'], 'count': r['count']} for r in rows]


def create(title: str, image_url: str, category: str = '', description: str = '', sort: int = 0, thumb_url: str = ''):
    db = get_db()
    cur = db.execute(
        "INSERT INTO gallery (title, image_url, thumb_url, category, description, sort) VALUES (?,?,?,?,?,?)",
        (title, image_url, thumb_url, category, description, sort),
    )
    db.commit()
    return cur.lastrowid


def update(item_id: int, **fields):
    db = get_db()
    sets, values = [], []
    for col in ('title', 'image_url', 'thumb_url', 'category', 'description', 'sort'):
        if fields.get(col) is not None:
            sets.append(f"{col} = ?")
            values.append(fields[col])
    if not sets:
        return False
    sets.append("updated_at = datetime('now')")
    values.append(item_id)
    db.execute(f"UPDATE gallery SET {', '.join(sets)} WHERE id = ?", values)
    db.commit()
    return True


def delete(item_id: int):
    db = get_db()
    db.execute("DELETE FROM gallery WHERE id = ?", (item_id,))
    db.commit()
