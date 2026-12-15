"""在内存中从旧版航区迁移，测试接口不会写入项目数据库。"""
import sqlite3
import unittest

from flask import Flask, g

from app.database import MIGRATIONS
from app.routes.geo_routes import geo_bp
from scripts.region_borders import load_district_counts


class WangtingTest(unittest.TestCase):
    def setUp(self):
        app = Flask(__name__)
        app.register_blueprint(geo_bp, url_prefix='/api')
        ctx = app.app_context()
        ctx.push()
        self.addCleanup(ctx.pop)
        db = g.db = sqlite3.connect(':memory:')
        self.addCleanup(db.close)
        db.row_factory = sqlite3.Row
        db.execute('PRAGMA foreign_keys=ON')
        for version, sql in MIGRATIONS:
            if version == 29:
                db.executescript("""
                    INSERT INTO star_region(region_id, name) VALUES ('wangting','王庭星区'), ('other','其他');
                    INSERT INTO district(region_id, name, capital, drawn, vertices) VALUES
                        ('wangting', '王庭航区', '王庭世界', 1, '[]'),
                        ('wangting', '自定义航区', '', 1, '[[0,0],[1,0],[1,1]]'),
                        ('other', '其他航区', '', 1, '[[0,0],[1,0],[1,1]]');
                """)
            if version == 30:
                db.executemany("INSERT INTO star_region(region_id, name) VALUES (?,?)",
                               [(rid, rid) for rid in load_district_counts() if rid != 'wangting'])
            db.executescript(sql)
        db.commit()
        self.client = app.test_client()
        self.url = '/api/regions/wangting/districts'

    def test_migration(self):
        cells = self.client.get(self.url).json['data']
        self.assertEqual([d['cell_index'] for d in cells], list(range(357)))
        self.assertTrue(all(not d['vertices'] and not d['drawn'] for d in cells))
        self.assertEqual(cells[183]['capital'], '王庭世界')
        self.assertIn('自定义航区', [d['name'] for d in cells])
        flat = self.client.get('/api/districts?drawn=1').json['data']
        self.assertEqual(list(flat), ['other'])
        self.assertEqual(flat['other'][0]['vertices'], [[0, 0], [1, 0], [1, 1]])

    def test_all_spatial_districts(self):
        grouped = self.client.get('/api/districts').json['data']
        counts = load_district_counts()
        self.assertEqual(sum(counts.values()), 2037)
        for rid, count in counts.items():
            with self.subTest(region=rid):
                cells = grouped[rid]
                self.assertEqual([d['cell_index'] for d in cells], list(range(count)))
                self.assertTrue(all(not d['vertices'] and not d['drawn'] for d in cells))
                if rid == 'wangting':
                    continue
                name = f'航区 {count:03d}'
                self.assertEqual(cells[-1]['name'], name)
                url = f'/api/regions/{rid}/districts'
                self.assertEqual(self.client.put(url, json={'name': name, 'capital': rid}).status_code, 200)
                self.assertEqual(self.client.get(url).json['data'][-1]['capital'], rid)
                self.assertEqual(self.client.put(url, json={'name': name, 'drawn': True}).status_code, 409)
                self.assertEqual(self.client.delete(f'{url}/{name}').status_code, 409)
        self.assertEqual(g.db.execute('PRAGMA foreign_key_check').fetchall(), [])

    def test_edit_metadata_only(self):
        put = lambda **data: self.client.put(self.url, json=data).status_code
        self.assertEqual(put(name='王庭航区', description='首府'), 200)
        self.assertEqual(put(name='王庭航区', vertices=[[1, 1]]), 409)
        self.assertEqual(put(name='新航区'), 409)
        self.assertEqual(self.client.delete(self.url + '/王庭航区').status_code, 409)
        cells = self.client.get('/api/districts').json['data']['wangting']
        self.assertEqual(len(cells), 357)
        self.assertEqual(cells[183]['description'], '首府')
        self.assertEqual(cells[183]['capital'], '王庭世界')
        self.assertEqual(self.client.put('/api/regions/other/districts', json={
            'name': '新航区', 'drawn': True, 'vertices': [[0, 0], [1, 0], [0, 1]]
        }).status_code, 200)
