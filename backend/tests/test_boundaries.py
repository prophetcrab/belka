"""从空库验证应用配置、导入边界和编辑器接口。"""
from contextlib import redirect_stdout
import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from app import create_app
from app.config import Config, SEED_DIR
from app.database import get_db
from app.migrations import MIGRATIONS
from scripts import seed_archive, seed_gallery, seed_geography, seed_regions
from scripts.region_borders import load_region_borders, load_district_counts


class BoundaryTest(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.path = Path(directory.name) / 'nested' / 'test.db'
        with redirect_stdout(io.StringIO()):
            self.app = create_app({'DATABASE': str(self.path), 'TESTING': True})
        self.client = self.app.test_client()

    def test_database_isolation_and_repeatable_seeds(self):
        self.assertTrue(self.path.exists())
        with self.app.app_context():
            db = get_db()
            version = db.execute('SELECT max(version) FROM schema_version').fetchone()[0]
            self.assertEqual(version, MIGRATIONS[-1][0])
            self.assertEqual(db.execute('SELECT count(*) FROM star_region').fetchone()[0], 0)

        with patch.object(Config, 'DATABASE', str(self.path)), redirect_stdout(io.StringIO()):
            for _ in range(2):
                for script in (seed_archive, seed_gallery, seed_geography, seed_regions):
                    script.main()

        outlines = load_region_borders()
        self.assertEqual(outlines.keys(), load_district_counts().keys())
        counts = {'regions': len(outlines)}
        for name in ('archive', 'gallery', 'geography'):
            source = (SEED_DIR / f'{name}.json').read_text(encoding='utf-8')
            counts['archive-docs' if name == 'archive' else name] = len(json.loads(source))
        for path, count in counts.items():
            with self.subTest(path=path):
                rows = self.client.get('/api/' + path).json['data']
                self.assertEqual(len(rows), count)
                if path == 'regions':
                    for row in rows:
                        self.assertEqual(row['vertices'], outlines[row['region_id']])
        with self.app.app_context():
            db = get_db()
            self.assertEqual(db.execute('SELECT count(*) FROM district').fetchone()[0], 2037)
            self.assertEqual(db.execute('PRAGMA foreign_key_check').fetchall(), [])

    def test_district_geometry_and_info_are_independent(self):
        self.client.put('/api/regions/test', json={'name': '测试'})
        url = '/api/regions/test/districts'
        vertices = [[0, 0], [1, 0], [0, 1]]
        for patch_data in [
            {'drawn': True, 'vertices': vertices},
            {'description': '说明'},
            {'vertices': vertices[::-1]},
        ]:
            result = self.client.put(url, json={'name': '甲', **patch_data})
            self.assertEqual(result.status_code, 200)
        district = self.client.get(url).json['data'][0]
        self.assertTrue(district['drawn'])
        self.assertEqual(district['vertices'], vertices[::-1])
        self.assertEqual(district['description'], '说明')

    def test_navigation_endpoints(self):
        self.client.put('/api/nations/n', json={'name': '国家'})
        self.client.put('/api/regions/test', json={'name': '星区', 'nation_id': 'n'})
        region = '/api/regions/test'
        self.assertEqual(self.client.get('/api/regions?nation=n').json['data'][0]['region_id'], 'test')
        for kind in ('routes', 'districts'):
            with self.subTest(kind=kind):
                url = f'{region}/{kind}'
                shape = {'name': '甲 1', 'drawn': True, 'vertices': [[0, 0], [1, 1]]}
                self.assertEqual(self.client.put(url, json=shape).status_code, 200)
                self.assertEqual(self.client.get(url).json['data'][0]['vertices'], shape['vertices'])
                self.assertEqual(self.client.get('/api/' + kind).json['data']['test'][0]['name'], shape['name'])
                self.assertEqual(self.client.delete(url + '/甲 1').status_code, 200)
                self.assertEqual(self.client.get(url).json['data'], [])

    def test_world_alias_and_invalid_input(self):
        self.client.put('/api/regions/test', json={'name': '测试'})
        for invalid in [[], {}, {'region_id': None}]:
            result = self.client.put('/api/worlds', json=invalid)
            self.assertEqual(result.status_code, 400)
            self.assertEqual(result.json['code'], 400)
        record = {'region_id': 'test', 'name': '原点', 'district_name': '航区', 'position': [0, 0]}
        self.assertEqual(self.client.put('/api/worlds', json=record).status_code, 200)
        world = self.client.get('/api/worlds?region=test').json['data'][0]
        self.assertEqual(world['owner_name'], '航区')
        self.assertEqual(world['position'], [0, 0])
