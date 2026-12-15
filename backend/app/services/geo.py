"""星图写入规则。空间块由分区算法生成，编辑资料时不能修改几何。"""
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
    if district.has_spatial_districts(region_id):
        if data.get('vertices') or data.get('drawn'):
            raise SpatialConflict('该星区的航区由三维分区生成，无法写入平面边界')
        if not district.has_cell(region_id, name):
            raise SpatialConflict('请编辑已有的航区')
    district.district_save(
        region_id, name, data.get('drawn'), data.get('vertices'),
        capital=data.get('capital'), inner_worlds=data.get('inner_worlds'),
        outer_worlds=data.get('outer_worlds'), inhabited_worlds=data.get('inhabited_worlds'),
        other_worlds=data.get('other_worlds'), population=data.get('population'),
        description=data.get('description'),
    )


def delete_district(region_id: str, name: str):
    if district.has_spatial_districts(region_id):
        raise SpatialConflict('三维航区的空间块不能单独删除')
    district.district_delete(region_id, name)


def save_route(region_id: str, data: dict):
    route.route_save(region_id, _name(data), data.get('drawn', False), data.get('vertices', []))


def save_world(data: dict):
    # 兼容旧版编辑器的 district_name 字段。
    if 'district_name' in data and 'owner_name' not in data:
        data = {**data, 'owner_name': data['district_name']}
    for key in ('region_id', 'owner_name', 'name'):
        if not isinstance(data.get(key), str) or not data[key].strip():
            raise InvalidInput(f'{key} 不能为空')
    world.world_save(data)
