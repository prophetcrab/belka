"""星区/航区/世界 API"""
from flask import Blueprint, current_app, request
from app.models import nation as geo_nation, region as geo_region
from app.models import district as geo_district, route as geo_route
from app.models import world as geo_world
from app.services import geo
from app.utils.response import success, error

geo_bp = Blueprint('geo', __name__)


@geo_bp.errorhandler(geo.InvalidInput)
def invalid_input(exc):
    return error(str(exc), 400)


@geo_bp.errorhandler(geo.SpatialConflict)
def spatial_conflict(exc):
    return error(str(exc), 409)


def _body():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        raise geo.InvalidInput('请求体必须是 JSON 对象')
    return data


# ═══════════════════════════════════════════
# 国家
# ═══════════════════════════════════════════
@geo_bp.route('/nations')
def list_nations():
    return success(geo_nation.nation_get_all())

@geo_bp.route('/nations/<nation_id>')
def get_nation(nation_id: str):
    r = geo_nation.nation_get(nation_id)
    return success(r) if r else error('不存在', 404)

@geo_bp.route('/nations/<nation_id>', methods=['PUT'])
def save_nation(nation_id: str):
    body = _body()
    geo_nation.nation_save(nation_id, body.get('name', nation_id), body.get('vertices', []), body.get('color', '#818cf8'))
    return success(None, '保存成功')

@geo_bp.route('/nations/<nation_id>', methods=['DELETE'])
def delete_nation(nation_id: str):
    geo_nation.nation_delete(nation_id)
    return success(None, '删除成功')


# ═══════════════════════════════════════════
# 星区
# ═══════════════════════════════════════════
@geo_bp.route('/regions')
def list_regions():
    nation = request.args.get('nation')
    if nation:
        return success(geo_region.region_get_by_nation(nation))
    return success(geo_region.region_get_all())

@geo_bp.route('/regions/<region_id>')
def get_region(region_id: str):
    r = geo_region.region_get(region_id)
    return success(r) if r else error('不存在', 404)

@geo_bp.route('/regions/<region_id>', methods=['PUT'])
def save_region(region_id: str):
    body = _body()
    # name / vertices 缺省时传 None，由模型层保持原值（支持仅更新部分字段）
    geo_region.region_save(region_id, body.get('name'), body.get('vertices'),
                    nation_id=body.get('nation_id'), color=body.get('color'))
    return success(None, '保存成功')

@geo_bp.route('/regions/<region_id>', methods=['DELETE'])
def delete_region(region_id: str):
    geo_region.region_delete(region_id)
    return success(None, '删除成功')


# ═══════════════════════════════════════════
# 航区
# ═══════════════════════════════════════════
@geo_bp.route('/regions/<region_id>/districts')
def list_districts(region_id: str):
    return success(geo_district.district_get_by_region(region_id))

@geo_bp.route('/districts')
def all_districts():
    return success(geo_district.district_get_all(drawn_only=request.args.get('drawn') == '1'))

@geo_bp.route('/regions/<region_id>/districts', methods=['PUT'])
def save_district(region_id: str):
    geo.save_district(region_id, _body())
    return success(None, '保存成功')

@geo_bp.route('/regions/<region_id>/districts/<name>', methods=['DELETE'])
def delete_district(region_id: str, name: str):
    geo.delete_district(region_id, name)
    return success(None, '删除成功')


# ═══════════════════════════════════════════
# 航道
# ═══════════════════════════════════════════
@geo_bp.route('/regions/<region_id>/routes')
def list_routes(region_id: str):
    return success(geo_route.route_get_by_region(region_id))


@geo_bp.route('/routes')
def all_routes():
    return success(geo_route.route_get_all())

@geo_bp.route('/regions/<region_id>/routes', methods=['PUT'])
def save_route(region_id: str):
    geo.save_route(region_id, _body())
    return success(None, '保存成功')

@geo_bp.route('/regions/<region_id>/routes/<name>', methods=['DELETE'])
def delete_route(region_id: str, name: str):
    geo_route.route_delete(region_id, name)
    return success(None, '删除成功')


# ═══════════════════════════════════════════
# 世界
# ═══════════════════════════════════════════
@geo_bp.route('/worlds')
def list_worlds():
    return success(geo_world.world_get_all(request.args.get('region')))


@geo_bp.route('/worlds/<region_id>/<owner_name>/<name>/position', methods=['PUT'])
def move_world(region_id: str, owner_name: str, name: str):
    geo.move_world(region_id, owner_name, name, _body())
    return success(None, '位置已保存')


@geo_bp.route('/worlds', methods=['PUT'])
def save_world():
    try:
        geo.save_world(_body())
    except (geo.InvalidInput, geo.SpatialConflict):
        raise
    except Exception:
        current_app.logger.exception('世界保存失败')
        return error('世界保存失败', 500)
    return success(None, '保存成功')

@geo_bp.route('/worlds/<region_id>/<owner_name>/<name>', methods=['DELETE'])
def delete_world(region_id: str, owner_name: str, name: str):
    geo_world.world_delete(region_id, owner_name, name)
    return success(None, '删除成功')
