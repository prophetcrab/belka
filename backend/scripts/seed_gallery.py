"""导入画廊作品到 SQLite

用法：
    1. 在 data/seeds/gallery.json 里补充作品
    2. cd backend && python scripts/seed_gallery.py

字段说明：
    title        作品名
    image_url    原图路径（public 下，如 '/gallery/xxx.jpg'），大图查看器使用
    thumb_url    缩略图路径（如 '/gallery/thumbs/xxx.jpg'），列表网格使用；留空则用原图
    category     分类（可留空）
    description  说明（可留空）
    sort         排序权重（小在前）

缩略图：原图往往几十 MB，网格直接加载会卡。缩略图放在 public/gallery/thumbs/，
        按「与原名同名、统一 .jpg、长边 960」生成（可用图片工具批量生成）。
        本脚本只记录路径，不生成缩略图（后端环境无图像库依赖）。

默认策略：按 image_url 去重 —— 已存在则更新，否则插入。
把 REPLACE_ALL 设为 True 会先清空 gallery 再全量写入。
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
    GALLERY = json.loads((SEED_DIR / 'gallery.json').read_text(encoding='utf-8'))
    app = create_app()
    with app.app_context():
        db = get_db()

        if REPLACE_ALL:
            db.execute('DELETE FROM gallery')

        inserted = updated = 0
        for g in GALLERY:
            url = g['image_url']
            thumb = g.get('thumb_url', '')
            row = db.execute('SELECT id FROM gallery WHERE image_url = ?', (url,)).fetchone()
            vals = (g.get('title', ''), url, thumb, g.get('category', ''), g.get('description', ''), int(g.get('sort', 0) or 0))
            if row:
                db.execute('''UPDATE gallery SET title=?, image_url=?, thumb_url=?, category=?, description=?, sort=?,
                           updated_at=datetime('now') WHERE id=?''', (*vals, row['id']))
                updated += 1
            else:
                db.execute('INSERT INTO gallery (title, image_url, thumb_url, category, description, sort) VALUES (?,?,?,?,?,?)', vals)
                inserted += 1

        db.commit()
        total = db.execute('SELECT COUNT(*) FROM gallery').fetchone()[0]
        print(f'Done: {inserted} inserted, {updated} updated, {total} total')


if __name__ == '__main__':
    main()
