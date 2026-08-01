"""星区/航区/世界 API"""
from flask import Blueprint, request
from app.models import geo
from app.utils.response import success, error

geo_bp = Blueprint('geo', __name__)


# ═══════════════════════════════════════════
# 国家
# ═══════════════════════════════════════════
@geo_bp.route('/nations')
def list_nations():
    return success(geo.nation_get_all())

@geo_bp.route('/nations/<nation_id>')
def get_nation(nation_id: str):
    r = geo.nation_get(nation_id)
    return success(r) if r else error('不存在', 404)

@geo_bp.route('/nations/<nation_id>', methods=['PUT'])
def save_nation(nation_id: str):
    body = request.get_json(silent=True) or {}
    geo.nation_save(nation_id, body.get('name', nation_id), body.get('vertices', []), body.get('color', '#818cf8'))
    return success(None, '保存成功')

@geo_bp.route('/nations/<nation_id>', methods=['DELETE'])
def delete_nation(nation_id: str):
    geo.nation_delete(nation_id)
    return success(None, '删除成功')


# ═══════════════════════════════════════════
# 星区
# ═══════════════════════════════════════════
@geo_bp.route('/regions')
def list_regions():
    nation = request.args.get('nation')
    if nation:
        return success(geo.region_get_by_nation(nation))
    return success(geo.region_get_all())

@geo_bp.route('/regions/<region_id>')
def get_region(region_id: str):
    r = geo.region_get(region_id)
    return success(r) if r else error('不存在', 404)

@geo_bp.route('/regions/<region_id>', methods=['PUT'])
def save_region(region_id: str):
    body = request.get_json(silent=True) or {}
    geo.region_save(region_id, body.get('name', region_id), body.get('vertices', []),
                    nation_id=body.get('nation_id'), color=body.get('color'))
    return success(None, '保存成功')

@geo_bp.route('/regions/<region_id>', methods=['DELETE'])
def delete_region(region_id: str):
    geo.region_delete(region_id)
    return success(None, '删除成功')


# ═══════════════════════════════════════════
# 航区/航道
# ═══════════════════════════════════════════
@geo_bp.route('/regions/<region_id>/districts')
def list_districts(region_id: str):
    return success(geo.district_get_by_region(region_id))

@geo_bp.route('/districts')
def all_districts():
    return success(geo.district_get_all())

@geo_bp.route('/regions/<region_id>/districts', methods=['PUT'])
def save_district(region_id: str):
    body = request.get_json(silent=True) or {}
    name = body.get('name', '').strip()
    if not name: return error('名称不能为空', 400)
    geo.district_save(region_id, name, body.get('kind', 'district'),
                      body.get('drawn', False), body.get('vertices', []))
    return success(None, '保存成功')

@geo_bp.route('/regions/<region_id>/districts/<name>', methods=['DELETE'])
def delete_district(region_id: str, name: str):
    geo.district_delete(region_id, name)
    return success(None, '删除成功')


# ═══════════════════════════════════════════
# 世界
# ═══════════════════════════════════════════
@geo_bp.route('/worlds')
def list_worlds():
    region = request.args.get('region')
    if region:
        return success(geo.world_get_by_region(region))
    return success(geo.world_get_all())

@geo_bp.route('/worlds', methods=['PUT'])
def save_world():
    body = request.get_json(silent=True) or {}
    required = ['region_id', 'district_name', 'name']
    for k in required:
        if not body.get(k, '').strip():
            return error(f'{k} 不能为空', 400)
    geo.world_save(body)
    return success(None, '保存成功')

@geo_bp.route('/worlds/<region_id>/<district_name>/<name>', methods=['DELETE'])
def delete_world(region_id: str, district_name: str, name: str):
    geo.world_delete(region_id, district_name, name)
    return success(None, '删除成功')
