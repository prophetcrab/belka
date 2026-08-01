"""角色数据模型"""
import json
from app.database import get_db


def get_all():
    db = get_db()
    rows = db.execute("SELECT * FROM character_profile ORDER BY id").fetchall()
    return [_parse(r) for r in rows]

def get(char_id: str):
    db = get_db()
    row = db.execute("SELECT * FROM character_profile WHERE char_id = ?", (char_id,)).fetchone()
    return _parse(row) if row else None

def save(char_id: str, data: dict):
    db = get_db()
    j = json.dumps(data, ensure_ascii=False)
    existing = db.execute("SELECT id FROM character_profile WHERE char_id = ?", (char_id,)).fetchone()
    if existing:
        db.execute("UPDATE character_profile SET data=?, updated_at=datetime('now') WHERE char_id=?",
                   (j, char_id))
    else:
        db.execute("INSERT INTO character_profile (char_id, data) VALUES (?,?)", (char_id, j))
    db.commit()

def delete(char_id: str):
    db = get_db()
    db.execute("DELETE FROM character_profile WHERE char_id = ?", (char_id,))
    db.commit()

def _parse(row) -> dict:
    d = dict(row)
    if d.get('data'):
        try:
            parsed = json.loads(d['data'])
            parsed['char_id'] = d['char_id']
            return parsed
        except json.JSONDecodeError:
            pass
    return d
