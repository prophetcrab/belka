"""综览相关 API"""
from flask import Blueprint, request

from app.models import overview
from app.utils.response import success, error

overview_bp = Blueprint('overview', __name__)


@overview_bp.route('/overviews')
def list_overviews():
    """获取综览列表"""
    data = overview.get_all()
    return success(data)


@overview_bp.route('/overviews/<int:overview_id>')
def get_overview(overview_id: int):
    """获取单条综览"""
    data = overview.get_by_id(overview_id)
    if data is None:
        return error("综览不存在", 404)
    return success(data)


@overview_bp.route('/overviews', methods=['POST'])
def create_overview():
    """新建综览"""
    body = request.get_json(silent=True) or {}
    title = body.get('title', '').strip()
    if not title:
        return error("标题不能为空", 400)
    content = body.get('content', '')
    new_id = overview.create(title, content)
    return success({'id': new_id}, "创建成功")


@overview_bp.route('/overviews/<int:overview_id>', methods=['PUT'])
def update_overview(overview_id: int):
    """更新综览"""
    if overview.get_by_id(overview_id) is None:
        return error("综览不存在", 404)
    body = request.get_json(silent=True) or {}
    title = body.get('title', '').strip() or None
    content = body.get('content')
    overview.update(overview_id, title=title, content=content)
    return success(None, "更新成功")


@overview_bp.route('/overviews/<int:overview_id>', methods=['DELETE'])
def delete_overview(overview_id: int):
    """删除综览"""
    if overview.get_by_id(overview_id) is None:
        return error("综览不存在", 404)
    overview.delete(overview_id)
    return success(None, "删除成功")
