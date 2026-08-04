"""国家 数据模型"""
import json
from app.database import get_db


def nation_get_all():
    db = get_db()
    rows = db.execute("SELECT * FROM nation ORDER BY id").fetchall()
    return [_nation_to_dict(r) for r in rows]

def nation_get(nation_id: str):
    db = get_db()
    row = db.execute("SELECT * FROM nation WHERE nation_id = ?", (nation_id,)).fetchone()
    return _nation_to_dict(row) if row else None

def nation_save(nation_id: str, name: str, vertices: list, color: str = '#818cf8'):
    db = get_db()
    v = json.dumps(vertices, ensure_ascii=False)
    existing = db.execute("SELECT id FROM nation WHERE nation_id = ?", (nation_id,)).fetchone()
    if existing:
        db.execute("UPDATE nation SET name=?, vertices=?, color=?, updated_at=datetime('now') WHERE nation_id=?",
                   (name, v, color, nation_id))
    else:
        db.execute("INSERT INTO nation (nation_id, name, vertices, color) VALUES (?,?,?,?)",
                   (nation_id, name, v, color))
    db.commit()

def nation_delete(nation_id: str):
    db = get_db()
    db.execute("DELETE FROM nation WHERE nation_id = ?", (nation_id,))
    db.commit()

def _nation_to_dict(row) -> dict:
    d = dict(row)
    if d.get('vertices'):
        try:
            d['vertices'] = json.loads(d['vertices'])
        except json.JSONDecodeError:
            pass
    return d
