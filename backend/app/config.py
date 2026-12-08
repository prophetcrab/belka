"""应用配置"""
import os


class Config:
    BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    DATABASE = os.path.join(BASE_DIR, 'data', 'belka.db')
    DEBUG = True
    # 注意：Flask 2.3 起 JSON_AS_ASCII 已失效，中文输出改由
    # create_app() 里的 app.json.ensure_ascii = False 控制
