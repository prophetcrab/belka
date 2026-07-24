"""故事相关 API（占位）"""
from flask import Blueprint

from app.models import story
from app.utils.response import success, not_found

story_bp = Blueprint('story', __name__)


@story_bp.route('/stories')
def list_stories():
    data = story.get_all()
    return success(data)


@story_bp.route('/stories/<int:story_id>')
def get_story(story_id: int):
    data = story.get_by_id(story_id)
    if data is None:
        return not_found('故事不存在')
    return success(data)
