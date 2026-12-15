"""导入地理条目到 SQLite"""
import json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from app import create_app
from app.config import SEED_DIR
from app.database import get_db


def main():
    entries = json.loads((SEED_DIR / 'geography.json').read_text(encoding='utf-8'))
    app = create_app()
    with app.app_context():
        db = get_db()
        for g in entries:
            db.execute('''INSERT OR REPLACE INTO geography (geo_id, name, subtitle, description, stats, sections)
                VALUES (?,?,?,?,?,?)''', (
                g['geo_id'], g['name'], g['subtitle'], g['description'],
                json.dumps(g['stats'], ensure_ascii=False),
                json.dumps(g['sections'], ensure_ascii=False),
            ))
        db.commit()
        print(f'Seeded {db.execute("SELECT COUNT(*) FROM geography").fetchone()[0]} geography entries')


if __name__ == '__main__':
    main()
