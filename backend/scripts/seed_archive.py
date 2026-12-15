"""导入大书库文章到 SQLite

用法：
    1. 在 data/seeds/archive.json 里按结构补充文章
    2. cd backend && python scripts/seed_archive.py

字段说明：
    code      编号，如 '理·001'（可留空）
    title     标题（必填）
    keywords  关键字列表，页面据此组织与筛选
    excerpt   摘要/首段，列表里展示（可留空）
    content   正文全文（页面将来展开详情时用，可留空）

默认策略：按 title 去重 —— 已存在同名文章则更新，否则插入。
把 REPLACE_ALL 设为 True 会先清空 archive_doc 再全量写入。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from app import create_app
from app.config import SEED_DIR
from app.database import get_db

REPLACE_ALL = False


def main():
    DOCS = json.loads((SEED_DIR / 'archive.json').read_text(encoding='utf-8'))
    app = create_app()
    with app.app_context():
        db = get_db()

        if REPLACE_ALL:
            db.execute('DELETE FROM archive_doc')

        inserted = updated = 0
        for d in DOCS:
            title = d['title']
            kw = json.dumps(d.get('keywords', []), ensure_ascii=False)
            row = db.execute('SELECT id FROM archive_doc WHERE title = ?', (title,)).fetchone()
            if row:
                db.execute('''UPDATE archive_doc SET code=?, keywords=?, excerpt=?, content=?,
                           updated_at=datetime('now') WHERE id=?''',
                           (d.get('code', ''), kw, d.get('excerpt', ''), d.get('content', ''), row['id']))
                updated += 1
            else:
                db.execute('INSERT INTO archive_doc (code, title, keywords, excerpt, content) VALUES (?,?,?,?,?)',
                           (d.get('code', ''), title, kw, d.get('excerpt', ''), d.get('content', '')))
                inserted += 1

        db.commit()
        total = db.execute('SELECT COUNT(*) FROM archive_doc').fetchone()[0]
        print(f'Done: {inserted} inserted, {updated} updated, {total} total')


if __name__ == '__main__':
    main()
