import sqlite3
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app.config import Config
db = sqlite3.connect(Config.DATABASE)
tables = db.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").fetchall()
for t in tables:
    name = t[0]
    cols = db.execute(f'PRAGMA table_info({name})').fetchall()
    count = db.execute(f'SELECT COUNT(*) FROM {name}').fetchone()[0]
    print(f'\n## {name} ({count} rows)')
    for c in cols:
        pk = 'PK' if c[5] else ''
        print(f'  {c[1]:20s} {c[2]:10s} {pk}')
db.close()
