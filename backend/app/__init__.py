"""Flask 应用工厂"""
from flask import Flask
from flask_cors import CORS

from .config import Config
from .database import init_db, close_db


def create_app(config: dict | None = None) -> Flask:
    app = Flask(__name__)
    app.config.from_object(Config)
    if config:
        app.config.update(config)

    # 中文直接输出，不转义成 \uXXXX（Flask 2.3+ 的正确开关；旧配置项 JSON_AS_ASCII 已无效）
    app.json.ensure_ascii = False

    # 跨域支持（前端开发时不同端口）
    CORS(app)

    app.teardown_appcontext(close_db)
    with app.app_context():
        init_db()

    # 注册路由
    from .routes import register_routes
    register_routes(app)

    # 健康检查端点
    @app.route('/api/health')
    def health():
        return {'status': 'ok'}

    return app
