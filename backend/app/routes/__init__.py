"""路由注册"""
from flask import Flask

from .character_routes import character_bp
from .world_routes import world_bp
from .story_routes import story_bp
from .gallery_routes import gallery_bp
from .overview_routes import overview_bp


def register_routes(app: Flask):
    app.register_blueprint(character_bp, url_prefix='/api')
    app.register_blueprint(world_bp, url_prefix='/api')
    app.register_blueprint(story_bp, url_prefix='/api')
    app.register_blueprint(gallery_bp, url_prefix='/api')
    app.register_blueprint(overview_bp, url_prefix='/api')
