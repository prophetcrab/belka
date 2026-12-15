"""SQLite 数据库连接与初始化"""
import sqlite3
from pathlib import Path

from flask import g, current_app

from .migrations import MIGRATIONS


def get_db() -> sqlite3.Connection:
    """获取当前请求的数据库连接"""
    if 'db' not in g:
        db_path = current_app.config['DATABASE']
        conn = sqlite3.connect(db_path)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA journal_mode=WAL")
        conn.execute("PRAGMA foreign_keys = ON")
        g.db = conn
    return g.db


def close_db(exception=None):
    """关闭数据库连接"""
    db = g.pop('db', None)
    if db is not None:
        db.close()


def init_db():
    """初始化数据库表结构（自动迁移）"""
    Path(current_app.config['DATABASE']).parent.mkdir(parents=True, exist_ok=True)
    conn = get_db()

    # 创建迁移版本表
    conn.execute("CREATE TABLE IF NOT EXISTS schema_version (version INTEGER PRIMARY KEY)")
    current = conn.execute("SELECT MAX(version) FROM schema_version").fetchone()[0] or 0

    # 按版本号依次执行迁移
    for ver, sql in MIGRATIONS:
        if ver > current:
            conn.executescript(sql)
            conn.execute("INSERT INTO schema_version (version) VALUES (?)", (ver,))
            print(f'[DB] Migrated to v{ver}')

    conn.commit()
