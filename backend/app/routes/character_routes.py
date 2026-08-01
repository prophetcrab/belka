"""角色 API"""
from flask import Blueprint, request
from app.models import character
from app.utils.response import success, error

char_bp = Blueprint('character', __name__)


@char_bp.route('/characters')
def list_characters():
    return success(character.get_all())

@char_bp.route('/characters/<char_id>')
def get_character(char_id: str):
    c = character.get(char_id)
    return success(c) if c else error('不存在', 404)

@char_bp.route('/characters/<char_id>', methods=['PUT'])
def save_character(char_id: str):
    body = request.get_json(silent=True) or {}
    if not body:
        return error('数据为空', 400)
    character.save(char_id, body)
    return success(None, '保存成功')

@char_bp.route('/characters/<char_id>', methods=['DELETE'])
def delete_character(char_id: str):
    character.delete(char_id)
    return success(None, '删除成功')
