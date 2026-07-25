"""SQLite 数据库连接与初始化"""
import sqlite3
import os

from flask import g, current_app


def get_db() -> sqlite3.Connection:
    """获取当前请求的数据库连接"""
    if 'db' not in g:
        db_path = current_app.config['DATABASE']
        # 确保 data 目录存在
        os.makedirs(os.path.dirname(db_path), exist_ok=True)
        conn = sqlite3.connect(db_path)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA foreign_keys = ON")
        g.db = conn
    return g.db


def close_db(exception=None):
    """关闭数据库连接"""
    db = g.pop('db', None)
    if db is not None:
        db.close()


def init_db():
    """初始化数据库表结构"""
    db_path = os.path.join(
        os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
        'data', 'belka.db'
    )
    os.makedirs(os.path.dirname(db_path), exist_ok=True)
    conn = sqlite3.connect(db_path)
    conn.executescript(SCHEMA)
    conn.commit()
    conn.close()


SCHEMA = """
CREATE TABLE IF NOT EXISTS character (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT    NOT NULL,
    title       TEXT,
    avatar_url  TEXT,
    element     TEXT,
    faction     TEXT,
    bio         TEXT,
    detail      TEXT,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS world_setting (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    category    TEXT    NOT NULL,
    title       TEXT    NOT NULL,
    content     TEXT,
    sort_order  INTEGER DEFAULT 0,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS character_relation (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    character_id_a  INTEGER NOT NULL,
    character_id_b  INTEGER NOT NULL,
    relation_type   TEXT,
    description     TEXT,
    FOREIGN KEY (character_id_a) REFERENCES character(id) ON DELETE CASCADE,
    FOREIGN KEY (character_id_b) REFERENCES character(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS story (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    title       TEXT    NOT NULL,
    summary     TEXT,
    content     TEXT,
    cover_url   TEXT,
    sort_order  INTEGER DEFAULT 0,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS overview (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    title       TEXT    NOT NULL,
    content     TEXT,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- 角色相关表（新版）
-- ============================================================

CREATE TABLE IF NOT EXISTS character_profile (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    name           TEXT    NOT NULL,
    title          TEXT,
    age            INTEGER,
    birth_era      TEXT,
    birth_year     INTEGER,
    height         REAL,
    weight         REAL,
    measurements   TEXT,
    faction        TEXT,
    faction_id     INTEGER,
    mage_rank      TEXT,
    magic_attr     TEXT,
    magic_level    TEXT,
    certifications TEXT,
    military_roles TEXT,
    military_ranks TEXT,
    bio            TEXT,
    combat_style   TEXT,
    appearance     TEXT,
    source_file    TEXT,
    sort_order     INTEGER DEFAULT 0,
    created_at     DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at     DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS character_image (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    character_id  INTEGER NOT NULL,
    category      TEXT    DEFAULT 'general',
    url           TEXT,
    file_path     TEXT,
    file_data     TEXT,
    caption       TEXT,
    is_primary    INTEGER DEFAULT 0,
    sort_order    INTEGER DEFAULT 0,
    created_at    DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (character_id) REFERENCES character_profile(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS character_timeline (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    character_id  INTEGER NOT NULL,
    era           TEXT,
    year          INTEGER,
    age           INTEGER,
    event         TEXT    NOT NULL,
    sort_order    INTEGER DEFAULT 0,
    FOREIGN KEY (character_id) REFERENCES character_profile(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS character_equipment (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    character_id  INTEGER NOT NULL,
    name          TEXT    NOT NULL,
    code          TEXT,
    description   TEXT,
    components    TEXT,
    FOREIGN KEY (character_id) REFERENCES character_profile(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS character_quote (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    character_id  INTEGER NOT NULL,
    quote_text    TEXT    NOT NULL,
    context       TEXT,
    speaker_info  TEXT,
    FOREIGN KEY (character_id) REFERENCES character_profile(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS gallery (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    title       TEXT,
    image_url   TEXT    NOT NULL,
    category    TEXT,
    description TEXT,
    character_id INTEGER,
    sort_order  INTEGER DEFAULT 0,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (character_id) REFERENCES character(id) ON DELETE SET NULL
);
"""
