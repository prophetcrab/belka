import sqlite3, os
db_path = os.path.join(os.path.dirname(__file__), '..', 'data', 'belka.db')
db = sqlite3.connect(db_path)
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
