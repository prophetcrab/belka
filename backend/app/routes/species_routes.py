"""帝国物种相关 API"""
import json

from flask import Blueprint, request

from app.models import species
from app.utils.response import success, error

species_bp = Blueprint('species', __name__)


@species_bp.route('/species')
def list_species():
    """获取物种条目，?category=智慧物种 按分类过滤"""
    category = request.args.get('category') or None
    data = species.get_all(category)
    return success(data)


@species_bp.route('/species/<int:species_id>')
def get_species(species_id: int):
    """获取单条物种"""
    data = species.get_by_id(species_id)
    if data is None:
        return error("物种不存在", 404)
    return success(data)


@species_bp.route('/species', methods=['POST'])
def create_species():
    """新建物种"""
    body = request.get_json(silent=True) or {}
    title = body.get('title', '').strip()
    if not title:
        return error("标题不能为空", 400)
    content = body.get('content', '')
    category = body.get('category', '')
    data = body.get('data')
    data_str = json.dumps(data, ensure_ascii=False) if data is not None else None
    new_id = species.create(title, content, category, data_str)
    return success({'id': new_id}, "创建成功")


@species_bp.route('/species/<int:species_id>', methods=['PUT'])
def update_species(species_id: int):
    """更新物种"""
    if species.get_by_id(species_id) is None:
        return error("物种不存在", 404)
    body = request.get_json(silent=True) or {}
    title = body.get('title', '').strip() or None
    content = body.get('content')
    category = body.get('category')
    data = body.get('data')
    data_str = json.dumps(data, ensure_ascii=False) if data is not None else None
    species.update(species_id, title=title, content=content, category=category, data=data_str)
    return success(None, "更新成功")


@species_bp.route('/species/<int:species_id>', methods=['DELETE'])
def delete_species(species_id: int):
    """删除物种"""
    if species.get_by_id(species_id) is None:
        return error("物种不存在", 404)
    species.delete(species_id)
    return success(None, "删除成功")
