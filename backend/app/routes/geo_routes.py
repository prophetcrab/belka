"""星区/航区/世界 API"""
from flask import Blueprint, request
from app.models import nation as geo_nation, region as geo_region
from app.models import district as geo_district, route as geo_route
from app.models import world as geo_world
from app.utils.response import success, error

geo_bp = Blueprint('geo', __name__)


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
    body = request.get_json(silent=True) or {}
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
    body = request.get_json(silent=True) or {}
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
    return success(geo_district.district_get_all())

@geo_bp.route('/regions/<region_id>/districts', methods=['PUT'])
def save_district(region_id: str):
    body = request.get_json(silent=True) or {}
    name = body.get('name', '').strip()
    if not name: return error('名称不能为空', 400)
    geo_district.district_save(region_id, name,
                      body.get('drawn', False), body.get('vertices', []),
                      capital=body.get('capital'),
                      inner_worlds=body.get('inner_worlds'),
                      outer_worlds=body.get('outer_worlds'),
                      inhabited_worlds=body.get('inhabited_worlds'),
                      other_worlds=body.get('other_worlds'),
                      population=body.get('population'),
                      description=body.get('description'))
    return success(None, '保存成功')

@geo_bp.route('/regions/<region_id>/districts/<name>', methods=['DELETE'])
def delete_district(region_id: str, name: str):
    geo_district.district_delete(region_id, name)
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
    body = request.get_json(silent=True) or {}
    name = body.get('name', '').strip()
    if not name: return error('名称不能为空', 400)
    geo_route.route_save(region_id, name,
                   body.get('drawn', False), body.get('vertices', []))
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
    region = request.args.get('region')
    if region:
        return success(geo_world.world_get_by_region(region))
    return success(geo_world.world_get_all())

@geo_bp.route('/worlds', methods=['PUT'])
def save_world():
    try:
        body = request.get_json(silent=True) or {}
        # 向后兼容：如果提供 district_name 但没有 owner_name
        if 'district_name' in body and 'owner_name' not in body:
            body['owner_name'] = body['district_name']
        required = ['region_id', 'owner_name', 'name']
        for k in required:
            if not body.get(k, '').strip():
                return error(f'{k} 不能为空', 400)
        geo_world.world_save(body)
        return success(None, '保存成功')
    except Exception as e:
        import traceback
        traceback.print_exc()
        return error(str(e), 500)

@geo_bp.route('/worlds/<region_id>/<owner_name>/<name>', methods=['DELETE'])
def delete_world(region_id: str, owner_name: str, name: str):
    geo_world.world_delete(region_id, owner_name, name)
    return success(None, '删除成功')
