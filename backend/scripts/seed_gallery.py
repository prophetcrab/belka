"""导入画廊作品到 SQLite

用法：
    1. 在 GALLERY 里补充作品（或改成从 JSON 读取）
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
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from app import create_app
from app.database import get_db

REPLACE_ALL = False

GALLERY = [
    {
        'title': '游猎骑士队 星辰游侠',
        'image_url': '/gallery/astral_ranger_kv.png',
        'thumb_url': '/gallery/thumbs/astral_ranger_kv.jpg',
        'category': '游猎骑士队',
        'description': '星辰游侠小队全员 · 原图 4014×2160',
        'sort': 1,
    },
    {
        'title': '艾尔希娅 · 弗雷斯缇娅',
        'image_url': '/gallery/aelsia_serious.jpg',
        'thumb_url': '/gallery/thumbs/aelsia_serious.jpg',
        'category': '',
        'description': '立绘 · 严肃 · 原图 7368×5500',
        'sort': 2,
    },
    {
        'title': '艾莉卡·凯恩·维拉莉丝',
        'image_url': '/gallery/erika.jpg',
        'thumb_url': '/gallery/thumbs/erika.jpg',
        'category': '',
        'description': '立绘 · 原图 11181×8000',
        'sort': 3,
    },
    {
        'title': '爱克莱尔·安维拉',
        'image_url': '/gallery/eclaire.png',
        'thumb_url': '/gallery/thumbs/eclaire.png',
        'category': '',
        'description': '立绘 · 原图 5906×5906 · 透明背景',
        'sort': 4,
    },
    {
        'title': '安娜·瑟勒斯',
        'image_url': '/gallery/anna.png',
        'thumb_url': '/gallery/thumbs/anna.png',
        'category': '',
        'description': '立绘 · 原图 8500×6400 · 透明背景',
        'sort': 5,
    },
    {
        'title': '格蕾·因杜伽·阿塔利娅',
        'image_url': '/gallery/grey.png',
        'thumb_url': '/gallery/thumbs/grey.png',
        'category': '',
        'description': '立绘 · 原图 12490×8000 · 透明背景',
        'sort': 6,
    },
    {
        'title': '卡萝尔·格蕾·格罗勒斯',
        'image_url': '/gallery/karol_1.jpg',
        'thumb_url': '/gallery/thumbs/karol_1.jpg',
        'category': '',
        'description': '立绘 · 原图 16682×8000',
        'sort': 7,
    },
    {
        'title': '卡萝尔·格蕾·格罗勒斯',
        'image_url': '/gallery/karol_2.jpg',
        'thumb_url': '/gallery/thumbs/karol_2.jpg',
        'category': '',
        'description': '立绘 · 原图 18696×10240',
        'sort': 8,
    },
    {
        'title': '露娜·缇安娜',
        'image_url': '/gallery/luna.jpg',
        'thumb_url': '/gallery/thumbs/luna.jpg',
        'category': '',
        'description': '立绘 · 原图 8668×8000',
        'sort': 9,
    },
    {
        'title': '米莉莎·弗洛依索卡尔',
        'image_url': '/gallery/melissa.png',
        'thumb_url': '/gallery/thumbs/melissa.png',
        'category': '',
        'description': '立绘 · 原图 12000×8020 · 透明背景',
        'sort': 10,
    },
    {
        'title': '塔莉雅娜·维斯塔梅拉',
        'image_url': '/gallery/talina.png',
        'thumb_url': '/gallery/thumbs/talina.png',
        'category': '',
        'description': '立绘 · 原图 8000×6000 · 透明背景',
        'sort': 11,
    },
    {
        'title': '伊莉莎·弗洛斯卡',
        'image_url': '/gallery/eliza.png',
        'thumb_url': '/gallery/thumbs/eliza.png',
        'category': '',
        'description': '立绘 · 原图 13981×8128 · 透明背景',
        'sort': 12,
    },
]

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
