"""地理自然 API"""
from flask import Blueprint, request
from app.models import geography
from app.utils.response import success, error

geog_bp = Blueprint('geography_api', __name__)


@geog_bp.route('/geography')
def list_geography():
    return success(geography.get_all())

@geog_bp.route('/geography/<geo_id>')
def get_geography(geo_id: str):
    g = geography.get(geo_id)
    return success(g) if g else error('不存在', 404)
