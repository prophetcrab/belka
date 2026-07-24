"""应用配置"""
import os


class Config:
    BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    DATABASE = os.path.join(BASE_DIR, 'data', 'belka.db')
    DEBUG = True
    JSON_AS_ASCII = False  # 支持中文返回
