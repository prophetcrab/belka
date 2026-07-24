"""角色相关 API"""
from flask import Blueprint

from app.models import character
from app.utils.response import success, not_found

character_bp = Blueprint('character', __name__)


@character_bp.route('/characters')
def list_characters():
    """获取角色列表"""
    data = character.get_all()
    return success(data)


@character_bp.route('/characters/<int:character_id>')
def get_character(character_id: int):
    """获取角色详情"""
    data = character.get_by_id(character_id)
    if data is None:
        return not_found('角色不存在')
    return success(data)


@character_bp.route('/characters/<int:character_id>/relations')
def get_character_relations(character_id: int):
    """获取角色关系"""
    data = character.get_relations(character_id)
    return success(data)
