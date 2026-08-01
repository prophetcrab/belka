"""SQLite 数据库连接与初始化"""
import sqlite3
import os

from flask import g, current_app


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
    db_path = os.path.join(
        os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
        'data', 'belka.db'
    )
    os.makedirs(os.path.dirname(db_path), exist_ok=True)
    conn = sqlite3.connect(db_path)
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA foreign_keys = ON")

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
    conn.close()


# ═══════════════════════════════════════════
# 迁移脚本（按版本号顺序执行）
# 改表结构只需在末尾加一条新迁移
# ═══════════════════════════════════════════
MIGRATIONS = [
    (1, """
        CREATE TABLE IF NOT EXISTS overview (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            title       TEXT    NOT NULL,
            content     TEXT,
            created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP
        );
    """),
    (2, """
        CREATE TABLE IF NOT EXISTS character_profile (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            char_id     TEXT    NOT NULL UNIQUE,
            data        TEXT    NOT NULL,
            created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP
        );
    """),
    (3, """
        CREATE TABLE IF NOT EXISTS star_region (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            region_id   TEXT    NOT NULL UNIQUE,
            name        TEXT    NOT NULL,
            subtitle    TEXT,
            description TEXT,
            stats       TEXT,
            sections    TEXT,
            vertices    TEXT,
            created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP
        );
    """),
    (4, """
        CREATE TABLE IF NOT EXISTS district (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            region_id   TEXT    NOT NULL,
            name        TEXT    NOT NULL,
            kind        TEXT    NOT NULL DEFAULT 'district',
            drawn       INTEGER NOT NULL DEFAULT 0,
            vertices    TEXT,
            created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (region_id) REFERENCES star_region(region_id) ON DELETE CASCADE
        );
    """),
    (5, """
        CREATE TABLE IF NOT EXISTS world (
            id            INTEGER PRIMARY KEY AUTOINCREMENT,
            region_id     TEXT    NOT NULL,
            district_name TEXT    NOT NULL,
            name          TEXT    NOT NULL,
            position      TEXT,
            stars         TEXT,
            planets       TEXT,
            affiliation   TEXT,
            description   TEXT,
            created_at    DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at    DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (region_id) REFERENCES star_region(region_id) ON DELETE CASCADE
        );
    """),
    (6, """
        CREATE UNIQUE INDEX IF NOT EXISTS idx_district_rid_name ON district(region_id, name);
    """),
    (7, """
        CREATE TABLE IF NOT EXISTS geography (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            geo_id      TEXT    NOT NULL UNIQUE,
            name        TEXT    NOT NULL,
            subtitle    TEXT,
            description TEXT,
            stats       TEXT,
            sections    TEXT,
            created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP
        );
    """),
    (8, """
        CREATE TABLE IF NOT EXISTS star (
            id         INTEGER PRIMARY KEY AUTOINCREMENT,
            world_id   INTEGER NOT NULL,
            name       TEXT    NOT NULL DEFAULT '',
            star_type  TEXT    NOT NULL DEFAULT 'G',
            color      TEXT    NOT NULL DEFAULT '#ffcc44',
            FOREIGN KEY (world_id) REFERENCES world(id) ON DELETE CASCADE
        );
        CREATE TABLE IF NOT EXISTS planet (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            world_id    INTEGER NOT NULL,
            name        TEXT    NOT NULL DEFAULT '',
            planet_type TEXT    NOT NULL DEFAULT '岩石',
            diameter    TEXT    NOT NULL DEFAULT '',
            temp_range  TEXT    NOT NULL DEFAULT '',
            habitability TEXT   NOT NULL DEFAULT '',
            species     TEXT    NOT NULL DEFAULT '[]',
            population  TEXT    NOT NULL DEFAULT '',
            city_type   TEXT    NOT NULL DEFAULT '',
            affiliation TEXT    NOT NULL DEFAULT '',
            description TEXT    NOT NULL DEFAULT '',
            FOREIGN KEY (world_id) REFERENCES world(id) ON DELETE CASCADE
        );
        CREATE TABLE IF NOT EXISTS satellite (
            id             INTEGER PRIMARY KEY AUTOINCREMENT,
            planet_id      INTEGER NOT NULL,
            name           TEXT    NOT NULL DEFAULT '',
            satellite_type TEXT    NOT NULL DEFAULT '岩石',
            diameter       TEXT    NOT NULL DEFAULT '',
            temp_range     TEXT    NOT NULL DEFAULT '',
            habitability   TEXT    NOT NULL DEFAULT '',
            population     TEXT    NOT NULL DEFAULT '',
            city_type      TEXT    NOT NULL DEFAULT '',
            affiliation    TEXT    NOT NULL DEFAULT '',
            description    TEXT    NOT NULL DEFAULT '',
            FOREIGN KEY (planet_id) REFERENCES planet(id) ON DELETE CASCADE
        );
        CREATE TABLE IF NOT EXISTS city (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            owner_type  TEXT    NOT NULL,
            owner_id    INTEGER NOT NULL,
            name        TEXT    NOT NULL DEFAULT '',
            population  TEXT    NOT NULL DEFAULT '',
            affiliation TEXT    NOT NULL DEFAULT '',
            description TEXT    NOT NULL DEFAULT ''
        );
    """),
    (9, """
        CREATE TABLE IF NOT EXISTS nation (
            id         INTEGER PRIMARY KEY AUTOINCREMENT,
            nation_id  TEXT    NOT NULL UNIQUE,
            name       TEXT    NOT NULL,
            vertices   TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
    """),
    (10, """
        ALTER TABLE nation ADD COLUMN color TEXT NOT NULL DEFAULT '#818cf8';
    """),
    (11, """
        ALTER TABLE star_region ADD COLUMN nation_id TEXT NOT NULL DEFAULT '';
    """),
    (12, """
        ALTER TABLE star_region ADD COLUMN color TEXT NOT NULL DEFAULT '';
    """),
    (13, """
        ALTER TABLE planet ADD COLUMN magic_density TEXT NOT NULL DEFAULT '';
    """),
    (14, """
        ALTER TABLE planet ADD COLUMN magic_attribute TEXT NOT NULL DEFAULT '';
    """),
    (15, """
        ALTER TABLE satellite ADD COLUMN species TEXT NOT NULL DEFAULT '[]';
    """),
    (16, """
        ALTER TABLE satellite ADD COLUMN magic_density TEXT NOT NULL DEFAULT '';
    """),
    (17, """
        ALTER TABLE satellite ADD COLUMN magic_attribute TEXT NOT NULL DEFAULT '';
    """),
]
