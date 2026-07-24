"""世界观相关 API"""
from flask import Blueprint

from app.models import world
from app.utils.response import success

world_bp = Blueprint('world', __name__)


@world_bp.route('/world-settings')
def list_world_settings():
    """获取世界观设定列表"""
    data = world.get_all()
    return success(data)
