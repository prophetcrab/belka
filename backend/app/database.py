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
    (18, """
        -- 1. 创建 route 表
        CREATE TABLE IF NOT EXISTS route (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            region_id   TEXT    NOT NULL,
            name        TEXT    NOT NULL,
            drawn       INTEGER NOT NULL DEFAULT 0,
            vertices    TEXT,
            created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (region_id) REFERENCES star_region(region_id) ON DELETE CASCADE
        );
        CREATE UNIQUE INDEX IF NOT EXISTS idx_route_rid_name ON route(region_id, name);

        -- 2. 迁移 kind='route' 的行到 route 表
        INSERT INTO route (region_id, name, drawn, vertices, created_at, updated_at)
        SELECT region_id, name, drawn, vertices, created_at, updated_at
        FROM district WHERE kind = 'route';

        -- 3. 从 district 删除已迁移的行
        DELETE FROM district WHERE kind = 'route';

        -- 4. 重建 district 表（去掉 kind 列）
        CREATE TABLE district_new (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            region_id   TEXT    NOT NULL,
            name        TEXT    NOT NULL,
            drawn       INTEGER NOT NULL DEFAULT 0,
            vertices    TEXT,
            created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (region_id) REFERENCES star_region(region_id) ON DELETE CASCADE
        );
        INSERT INTO district_new SELECT id, region_id, name, drawn, vertices, created_at, updated_at FROM district;
        DROP TABLE district;
        ALTER TABLE district_new RENAME TO district;
        CREATE UNIQUE INDEX IF NOT EXISTS idx_district_rid_name ON district(region_id, name);

        -- 5. world 表：新增 owner_type，重命名 district_name → owner_name
        ALTER TABLE world ADD COLUMN owner_type TEXT NOT NULL DEFAULT 'district';
        ALTER TABLE world RENAME COLUMN district_name TO owner_name;
    """),
    (19, """
        ALTER TABLE district ADD COLUMN capital TEXT NOT NULL DEFAULT '';
        ALTER TABLE district ADD COLUMN inner_worlds TEXT NOT NULL DEFAULT '';
        ALTER TABLE district ADD COLUMN outer_worlds TEXT NOT NULL DEFAULT '';
        ALTER TABLE district ADD COLUMN inhabited_worlds TEXT NOT NULL DEFAULT '';
        ALTER TABLE district ADD COLUMN other_worlds TEXT NOT NULL DEFAULT '';
        ALTER TABLE district ADD COLUMN population TEXT NOT NULL DEFAULT '';
    """),
    (20, """
        ALTER TABLE district ADD COLUMN description TEXT NOT NULL DEFAULT '';
    """),
    (21, """
        CREATE TABLE IF NOT EXISTS species (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            title       TEXT    NOT NULL,
            content     TEXT,
            created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP
        );
    """),
    (22, """
        ALTER TABLE species ADD COLUMN category TEXT NOT NULL DEFAULT '';
    """),
    (23, """
        ALTER TABLE species ADD COLUMN data TEXT;
    """),
    (24, """
        -- 大书库文章：以关键字组织，无分类层级
        CREATE TABLE IF NOT EXISTS archive_doc (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            code        TEXT    NOT NULL DEFAULT '',
            title       TEXT    NOT NULL,
            keywords    TEXT    NOT NULL DEFAULT '[]',   -- JSON 数组
            excerpt     TEXT    NOT NULL DEFAULT '',     -- 摘要/首段
            content     TEXT    NOT NULL DEFAULT '',     -- 正文
            created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP
        );
        CREATE INDEX IF NOT EXISTS idx_archive_keywords ON archive_doc(keywords);
    """),
    (25, """
        -- 画廊作品
        CREATE TABLE IF NOT EXISTS gallery (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            title       TEXT    NOT NULL DEFAULT '',
            image_url   TEXT    NOT NULL DEFAULT '',
            category    TEXT    NOT NULL DEFAULT '',
            description TEXT    NOT NULL DEFAULT '',
            sort        INTEGER NOT NULL DEFAULT 0,
            created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP
        );
    """),
    (26, """
        -- 重建 gallery：旧表为遗留结构（含 character_id 外键、sort_order），字段与现模型不符
        DROP TABLE IF EXISTS gallery;
        CREATE TABLE gallery (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            title       TEXT    NOT NULL DEFAULT '',
            image_url   TEXT    NOT NULL DEFAULT '',
            category    TEXT    NOT NULL DEFAULT '',
            description TEXT    NOT NULL DEFAULT '',
            sort        INTEGER NOT NULL DEFAULT 0,
            created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP
        );
    """),
    (27, """
        -- 画廊缩略图：列表网格加载缩略图，大图查看器加载原图
        ALTER TABLE gallery ADD COLUMN thumb_url TEXT NOT NULL DEFAULT '';
    """),
    (28, """
        -- 简史并入大书库（史·023），首页弹窗与其数据源废弃
        DROP TABLE IF EXISTS overview;
    """),
]
