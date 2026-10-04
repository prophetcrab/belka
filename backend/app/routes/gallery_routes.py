"""画廊 API"""
from flask import Blueprint, request

from app.models import gallery
from app.utils.response import success, error

gallery_bp = Blueprint('gallery', __name__)


@gallery_bp.route('/gallery')
def list_gallery():
    """作品列表，?category=场景 按分类过滤"""
    category = request.args.get('category') or None
    return success(gallery.get_all(category))


@gallery_bp.route('/gallery-categories')
def list_categories():
    """分类索引（含数量）"""
    return success(gallery.categories())


@gallery_bp.route('/gallery/<int:item_id>')
def get_item(item_id: int):
    it = gallery.get_by_id(item_id)
    return success(it) if it else error('作品不存在', 404)


@gallery_bp.route('/gallery', methods=['POST'])
def create_item():
    body = request.get_json(silent=True) or {}
    image_url = (body.get('image_url') or '').strip()
    if not image_url:
        return error('图片地址不能为空', 400)
    new_id = gallery.create(
        body.get('title', ''), image_url,
        body.get('category', ''), body.get('description', ''),
        int(body.get('sort', 0) or 0), body.get('thumb_url', ''),
    )
    return success({'id': new_id}, '创建成功')


@gallery_bp.route('/gallery/<int:item_id>', methods=['PUT'])
def update_item(item_id: int):
    if gallery.get_by_id(item_id) is None:
        return error('作品不存在', 404)
    body = request.get_json(silent=True) or {}
    gallery.update(
        item_id,
        title=body.get('title'),
        image_url=body.get('image_url'),
        thumb_url=body.get('thumb_url'),
        category=body.get('category'),
        description=body.get('description'),
        sort=body.get('sort'),
    )
    return success(None, '更新成功')


@gallery_bp.route('/gallery/<int:item_id>', methods=['DELETE'])
def delete_item(item_id: int):
    if gallery.get_by_id(item_id) is None:
        return error('作品不存在', 404)
    gallery.delete(item_id)
    return success(None, '删除成功')
