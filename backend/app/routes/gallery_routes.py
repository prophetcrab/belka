"""画廊相关 API（占位）"""
from flask import Blueprint

from app.models import gallery
from app.utils.response import success

gallery_bp = Blueprint('gallery', __name__)


@gallery_bp.route('/gallery')
def list_gallery():
    data = gallery.get_all()
    return success(data)
