"""地理自然数据模型"""
import json
from app.database import get_db


def get_all():
    db = get_db()
    rows = db.execute("SELECT * FROM geography ORDER BY id").fetchall()
    return [_parse(r) for r in rows]

def get(geo_id: str):
    db = get_db()
    row = db.execute("SELECT * FROM geography WHERE geo_id = ?", (geo_id,)).fetchone()
    return _parse(row) if row else None

def save(geo_id: str, name: str, data: dict):
    db = get_db()
    subtitle = data.get('subtitle', '')
    description = data.get('description', '')
    stats = json.dumps(data.get('stats', []), ensure_ascii=False)
    sections = json.dumps(data.get('sections', []), ensure_ascii=False)
    existing = db.execute("SELECT id FROM geography WHERE geo_id = ?", (geo_id,)).fetchone()
    if existing:
        db.execute("UPDATE geography SET name=?, subtitle=?, description=?, stats=?, sections=?, updated_at=datetime('now') WHERE geo_id=?",
                   (name, subtitle, description, stats, sections, geo_id))
    else:
        db.execute("INSERT INTO geography (geo_id, name, subtitle, description, stats, sections) VALUES (?,?,?,?,?,?)",
                   (geo_id, name, subtitle, description, stats, sections))
    db.commit()

def _parse(row) -> dict:
    d = dict(row)
    for field in ('stats', 'sections'):
        if d.get(field):
            try: d[field] = json.loads(d[field])
            except json.JSONDecodeError: pass
    return d
