"""路由注册"""
from flask import Flask

from .overview_routes import overview_bp
from .geo_routes import geo_bp
from .character_routes import char_bp
from .geography_routes import geog_bp
from .species_routes import species_bp
from .archive_routes import archive_bp
from .gallery_routes import gallery_bp


def register_routes(app: Flask):
    app.register_blueprint(overview_bp, url_prefix='/api')
    app.register_blueprint(geo_bp, url_prefix='/api')
    app.register_blueprint(char_bp, url_prefix='/api')
    app.register_blueprint(geog_bp, url_prefix='/api')
    app.register_blueprint(species_bp, url_prefix='/api')
    app.register_blueprint(archive_bp, url_prefix='/api')
    app.register_blueprint(gallery_bp, url_prefix='/api')
