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

    def test_world_position_and_rename(self):
        self.client.put('/api/regions/test', json={'name': '测试'})
        url = '/api/worlds'
        world = {
            'region_id': 'test', 'owner_name': '航区', 'name': '甲', 'previous_name': None,
            'position': [-4.03, 0.032, 0.36], 'stars': [{'name': '主星', 'type': 'NS'}],
            'planets': [{'name': '行星', 'type': '冰', 'satellites': [
                {'name': '卫星', 'cities': [{'name': '月城'}]},
            ]}],
        }

        def save(**changes):
            return self.client.put(url, json={**world, **changes}).status_code

        with self.app.app_context():
            self.assertEqual(save(), 200)
            self.assertEqual(save(position=[0, 0]), 409)
            self.assertEqual(save(previous_name='甲', name='乙'), 200)
            self.assertEqual(save(previous_name='甲', name='丙'), 409)
            self.assertEqual(save(name='丙'), 200)
            self.assertEqual(save(previous_name='乙', name='丙'), 409)
            for invalid in ([0], [0, 1, True], ['0', 1], [1, 2, 3, 4], '1,2,3'):
                self.assertEqual(save(previous_name='乙', name='乙', position=invalid), 400)

        rows = self.client.get(url).json['data']
        self.assertEqual([row['name'] for row in rows], ['乙', '丙'])
        self.assertEqual(rows[0]['position'], world['position'])
        self.assertEqual(rows[0]['stars'][0]['type'], 'NS')
        self.assertEqual(rows[0]['planets'][0]['type'], '冰')
        moon = rows[0]['planets'][0]['satellites'][0]
        self.assertEqual(moon['cities'][0]['name'], '月城')

    def test_world_affiliation_paths(self):
        self.client.put('/api/regions/test', json={'name': '测试'})
        path = '贝尔卡帝国-王庭-维多利亚公爵'
        moon = {
            'name': '索斯', 'type': '都市', 'diameter': '1300', 'cityType': '都市世界',
            'magicDensity': '28000', 'population': '1400 亿', 'species': ['贝尔卡人'],
            'affiliation': path, 'cities': [{'name': '甲城', 'affiliation': path + '-甲城'}],
        }
        record = {
            'region_id': 'test', 'owner_name': '航区', 'name': '测试星系', 'affiliation': '贝尔卡帝国',
            'planets': [{'type': '王庭世界', 'affiliation': '贝尔卡帝国-王庭', 'satellites': [
                {'type': '王庭轨道群'}, moon,
            ]}],
        }
        self.assertEqual(self.client.put('/api/worlds', json=record).status_code, 200)
        saved = self.client.get('/api/worlds?region=test').json['data'][0]
        self.assertEqual(saved['affiliation'], record['affiliation'])
        planet = saved['planets'][0]
        self.assertEqual(planet['affiliation'], '贝尔卡帝国-王庭')
        orbit, sos = planet['satellites']
        self.assertEqual(orbit['type'], '王庭轨道群')
        self.assertEqual(sos['cities'][0]['affiliation'], path + '-甲城')
        for key in moon.keys() - {'cities'}:
            self.assertEqual(sos[key], moon[key])

    def test_orbits_structures_and_belts(self):
        self.client.put('/api/regions/test', json={'name': '测试'})
        url = '/api/worlds'
        belt = {'name': '甲带', 'material': '晶簇', 'after': 0, 'width': 25, 'density': 75}
        station = {'type': '人工构造体', 'diameter': '850 m', 'structure': '深空观测站'}
        world = {
            'region_id': 'test', 'owner_name': '航区', 'name': '甲',
            'stars': [{'diameter': '200万公里'}],
            'planets': [{**station, 'structure': '太空港', 'satellites': [station]}],
            'belts': [belt, {**belt, 'name': '乙带', 'material': '金属', 'after': 1}],
        }
        self.assertEqual(self.client.put(url, json=world).status_code, 200)
        for invalid in ({'after': 2}, {'width': 0}, {'density': 101}, {'material': '未知'}, {'width': True}):
            result = self.client.put(url, json={**world, 'belts': [{**belt, **invalid}]})
            self.assertEqual(result.status_code, 400)
        self.assertEqual(self.client.put(url, json={**world, 'planets': [{'structure': '未知'}]}).status_code, 400)
        saved = self.client.get(url).json['data'][0]
        self.assertEqual(saved['belts'], world['belts'])
        self.assertEqual(saved['stars'][0]['diameter'], '200万公里')
        self.assertEqual(saved['planets'][0]['structure'], '太空港')
        moon = saved['planets'][0]['satellites'][0]
        self.assertEqual(moon['structure'], '深空观测站')
        self.assertEqual(moon['diameter'], '850 m')
        self.assertEqual(self.client.put(url, json={**world, 'belts': [belt]}).status_code, 200)
        self.assertEqual(self.client.get(url).json['data'][0]['belts'], [belt])
        self.assertEqual(self.client.delete(url + '/test/航区/甲').status_code, 200)
        with self.app.app_context():
            self.assertEqual(get_db().execute('SELECT count(*) FROM asteroid_belt').fetchone()[0], 0)

    def test_move_updates_only_position(self):
        self.client.put('/api/regions/test', json={'name': '测试'})
        url = '/api/worlds'
        record = {
            'region_id': 'test', 'owner_name': '航区', 'name': '甲', 'description': '新资料',
            'stars': [{'name': '主星'}],
            'planets': [{'cities': [{'name': '地表'}], 'satellites': [{'cities': [{'name': '月面'}]}]}],
            'belts': [{'material': '混合', 'after': 1, 'density': 60, 'width': 40}],
        }
        self.assertEqual(self.client.put(url, json=record).status_code, 200)
        before = self.client.get(url).json['data'][0]
        path = url + '/test/航区/甲/position'
        self.assertEqual(self.client.put(path, json={'position': [0, True]}).status_code, 400)
        self.assertEqual(self.client.put(path, json={}).status_code, 400)
        self.assertEqual(self.client.put(url + '/test/航区/乙/position', json={'position': [0, 0]}).status_code, 409)
        position = [1, -.5, 3]
        with self.app.app_context():
            statements = []
            db = get_db()
            db.set_trace_callback(statements.append)
            result = self.client.put(path, json={'position': position, 'description': '旧资料', 'planets': []})
            db.set_trace_callback(None)
            self.assertEqual(result.status_code, 200)
            self.assertFalse(any(q.lstrip().startswith(('DELETE', 'INSERT')) for q in statements))
        moved = self.client.get(url).json['data'][0]
        self.assertEqual(moved['position'], position)
        for key in ('stars', 'planets', 'belts', 'description'):
            self.assertEqual(moved[key], before[key])
        planet = moved['planets'][0]
        self.assertEqual(planet['cities'][0]['name'], '地表')
        self.assertEqual(planet['satellites'][0]['cities'][0]['name'], '月面')
        self.assertEqual(self.client.get(url + '?region=other').json['data'], [])

        # 另一个编辑器仍打开旧资料，保存时不应回滚刚刚移动过的位置。
        edited = {**record, 'previous_name': '甲', 'description': '编辑资料'}
        self.assertEqual(self.client.put(url, json=edited).status_code, 200)
        updated = self.client.get(url).json['data'][0]
        self.assertEqual(updated['position'], position)
        self.assertEqual(updated['description'], '编辑资料')
        self.assertEqual(self.client.put(url, json={**edited, 'position': None}).status_code, 200)
        self.assertIsNone(self.client.get(url).json['data'][0]['position'])

    def test_region_cascade_clears_only_its_cities(self):
        for region in ('a', 'b'):
            self.client.put('/api/regions/' + region, json={'name': region})
            city = {'name': region}
            planet = {'cities': [city], 'satellites': [{'cities': [city]}]}
            data = {'region_id': region, 'owner_name': '航区', 'name': '世界', 'planets': [planet]}
            self.assertEqual(self.client.put('/api/worlds', json=data).status_code, 200)
        self.assertEqual(self.client.delete('/api/regions/a').status_code, 200)
        with self.app.app_context():
            rows = get_db().execute('SELECT name FROM city').fetchall()
            self.assertEqual([r['name'] for r in rows], ['b', 'b'])

    def test_world_list_loads_related_rows_in_batches(self):
        self.client.put('/api/regions/test', json={'name': '测试'})
        url = '/api/worlds'
        for i in range(12):
            data = {'region_id': 'test', 'owner_name': '航区', 'name': str(i),
                    'planets': [{'name': str(i), 'satellites': [{'name': str(i)}]}]}
            self.assertEqual(self.client.put(url, json=data).status_code, 200)
        with self.app.app_context():
            queries = []
            db = get_db()
            db.set_trace_callback(queries.append)
            rows = self.client.get(url + '?region=test').json['data']
            db.set_trace_callback(None)
            self.assertLessEqual(len([q for q in queries if q.startswith('SELECT')]), 7)
        self.assertEqual(len(rows), 12)
        for row in rows:
            self.assertEqual(row['name'], row['planets'][0]['satellites'][0]['name'])
