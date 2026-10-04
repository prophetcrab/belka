"""大书库文章 API"""
from flask import Blueprint, request

from app.models import archive
from app.utils.response import success, error

archive_bp = Blueprint('archive', __name__)


@archive_bp.route('/archive-docs')
def list_docs():
    """文章列表，?keyword=军事 按关键字过滤"""
    keyword = request.args.get('keyword') or None
    return success(archive.get_all(keyword))


@archive_bp.route('/archive-keywords')
def list_keywords():
    """关键字索引（含出现次数）"""
    return success(archive.keyword_index())


@archive_bp.route('/archive-docs/<int:doc_id>')
def get_doc(doc_id: int):
    d = archive.get_by_id(doc_id)
    return success(d) if d else error('文章不存在', 404)


@archive_bp.route('/archive-docs', methods=['POST'])
def create_doc():
    body = request.get_json(silent=True) or {}
    title = (body.get('title') or '').strip()
    if not title:
        return error('标题不能为空', 400)
    new_id = archive.create(
        body.get('code', ''), title, body.get('keywords', []),
        body.get('excerpt', ''), body.get('content', ''),
    )
    return success({'id': new_id}, '创建成功')


@archive_bp.route('/archive-docs/<int:doc_id>', methods=['PUT'])
def update_doc(doc_id: int):
    if archive.get_by_id(doc_id) is None:
        return error('文章不存在', 404)
    body = request.get_json(silent=True) or {}
    archive.update(
        doc_id,
        code=body.get('code'),
        title=(body.get('title') or '').strip() or None,
        keywords=body.get('keywords'),
        excerpt=body.get('excerpt'),
        content=body.get('content'),
    )
    return success(None, '更新成功')


@archive_bp.route('/archive-docs/<int:doc_id>', methods=['DELETE'])
def delete_doc(doc_id: int):
    if archive.get_by_id(doc_id) is None:
        return error('文章不存在', 404)
    archive.delete(doc_id)
    return success(None, '删除成功')
