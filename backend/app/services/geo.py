"""星图写入规则。空间块由分区算法生成，编辑资料时不能修改几何。"""
from sys import float_info

from app.models import district, route, world


class InvalidInput(ValueError):
    pass


class SpatialConflict(ValueError):
    pass


def _name(data):
    name = data.get('name')
    if not isinstance(name, str) or not name.strip():
        raise InvalidInput('名称不能为空')
    return name.strip()


def save_district(region_id: str, data: dict):
    name = _name(data)
    if '/' in name:
        raise InvalidInput('航区名称不能包含 /')
    previous = data.get('previous_name')
    if 'previous_name' in data and (not isinstance(previous, str) or not previous.strip()):
        raise InvalidInput('原航区名称无效')
    if district.has_spatial_districts(region_id):
        if data.get('vertices') or data.get('drawn'):
            raise SpatialConflict('该星区的航区由三维分区生成，无法写入平面边界')
        previous = previous or name
        if not district.has_cell(region_id, previous):
            raise SpatialConflict('航区不存在或已改名，请刷新后重试')
    try:
        district.district_save(
            region_id, name, data.get('drawn'), data.get('vertices'),
            capital=data.get('capital'), inner_worlds=data.get('inner_worlds'),
            outer_worlds=data.get('outer_worlds'), inhabited_worlds=data.get('inhabited_worlds'),
            other_worlds=data.get('other_worlds'), population=data.get('population'),
            description=data.get('description'), previous_name=previous,
        )
    except district.DistrictConflict as exc:
        raise SpatialConflict(str(exc)) from exc


def delete_district(region_id: str, name: str):
    if district.has_spatial_districts(region_id):
        raise SpatialConflict('三维航区的空间块不能单独删除')
    district.district_delete(region_id, name)


def save_route(region_id: str, data: dict):
    route.route_save(region_id, _name(data), data.get('drawn', False), data.get('vertices', []))


def _check_position(position):
    if (not isinstance(position, list) or len(position) not in (2, 3)
            or not all(type(n) in (float, int) and abs(n) <= float_info.max for n in position)):
        raise InvalidInput('世界坐标应为 XZ 或 XYZ 数值')


def move_world(region_id: str, owner_name: str, name: str, data: dict):
    position = data.get('position')
    _check_position(position)
    if not world.world_move(region_id, owner_name, name, position):
        raise SpatialConflict('原世界已被改名或删除，请刷新后重试')


def _check_bodies(bodies, *, allow_moons=False):
    if not isinstance(bodies, list):
        raise InvalidInput('天体应为列表')
    for body in bodies:
        if not isinstance(body, dict):
            raise InvalidInput('天体数据格式错误')
        if body.get('structure', '') not in ('', '太空港', '居住体', '海军舰队基地', '轨道船坞', '恒星能源站', '深空观测站'):
            raise InvalidInput('未知的人工构造体类型')
        if type(body.get('diameter', '')) not in (str, int, float):
            raise InvalidInput('直径应为文本或数值')
        species = body.get('species', [])
        cities = body.get('cities', [])
        if not isinstance(species, list) or not all(isinstance(item, str) for item in species):
            raise InvalidInput('适应物种应为名称列表')
        if not isinstance(cities, list) or not all(isinstance(city, dict) for city in cities):
            raise InvalidInput('城市应为对象列表')
        if allow_moons:
            _check_bodies(body.get('satellites', []))


def save_world(data: dict):
    # 兼容旧版编辑器的 district_name 字段。
    if 'district_name' in data and 'owner_name' not in data:
        data = {**data, 'owner_name': data['district_name']}
    for key in ('region_id', 'owner_name', 'name'):
        if not isinstance(data.get(key), str) or not data[key].strip():
            raise InvalidInput(f'{key} 不能为空')
    previous = data.get('previous_name')
    if previous is not None and (not isinstance(previous, str) or not previous.strip()):
        raise InvalidInput('原世界名称无效')
    if data.get('position') is not None:
        _check_position(data['position'])
    planets = data.get('planets', [])
    _check_bodies(data.get('stars', []))
    _check_bodies(planets, allow_moons=True)
    belts = data.get('belts', [])
    if not isinstance(belts, list):
        raise InvalidInput('小行星带应为列表')
    for belt in belts:
        if (not isinstance(belt, dict) or not isinstance(belt.get('name', ''), str)
                or belt.get('material') not in ('硅酸岩', '金属', '水冰', '碳质', '晶簇', '混合')
                or type(belt.get('after')) is not int or not 0 <= belt['after'] <= len(planets)
                or any(type(belt.get(k)) is not int or not 1 <= belt[k] <= 100 for k in ('width', 'density'))):
            raise InvalidInput('请检查小行星带的材质、位置、宽度和密度')
    try:
        world.world_save(data)
    except world.WorldConflict as exc:
        raise SpatialConflict(str(exc)) from exc
