"""应用与维护脚本共用的路径配置。"""
import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[1]
SEED_DIR = BASE_DIR / 'data' / 'seeds'
MAP_DIR = BASE_DIR.parent / 'shared' / 'map'


class Config:
    # 相对路径始终以 backend 为基准，避免脚本从不同目录启动时连接到不同的库。
    DATABASE = str(BASE_DIR / (os.getenv('BELKA_DATABASE') or 'data/belka.db'))
    DEBUG = True
