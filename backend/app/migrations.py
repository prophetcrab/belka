"""已发布的 SQLite 迁移保持不变，新版本追加到末尾。"""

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
    (29, """
        -- 王庭的空间块按种子 357 的生成顺序编号，从 0 开始。几何由星区轮廓重建。
        BEGIN;
        ALTER TABLE district ADD COLUMN cell_index INTEGER;
        CREATE UNIQUE INDEX idx_district_cell ON district(region_id, cell_index)
            WHERE cell_index IS NOT NULL;

        -- 仅迁移名称和资料。王庭世界在中面落入第 184 块，其余名称取原位置附近的独立块。
        WITH labels(name, idx) AS (VALUES
            ('王庭航区',183), ('芬里尔航区',192), ('安维拉-格罗顿航区',349),
            ('特拉吉航区',89), ('特里夫卡航区',112), ('罗卡拉斯航区',278),
            ('赛索斯航区',174), ('拉马拉特航区',259), ('玛纳夫斯特航区',37),
            ('娜娜伊特航区',72), ('拉提斯航区',347), ('海拉利昂航区',50),
            ('赛斯特航区',109), ('莱卡莱福特航区',166), ('纳木特航区',291),
            ('海洛尔航区',321), ('迪丝蒂特航区',57), ('赫鲁航区',295),
            ('尼纳特航区',146), ('弗莱斯航区',22), ('阿罗哈尔航区',296),
            ('特拉基斯塔航区',67), ('索鲁特航区',79), ('赫莱卡罗航区',201), ('尼亚特航区',229)
        )
        UPDATE district SET drawn=0, vertices='[]',
            cell_index=(SELECT idx FROM labels WHERE labels.name=district.name)
        WHERE region_id='wangting';

        -- 其他副本可能另有已命名航区，先按原记录顺序占用空位，再补齐编号。
        CREATE TEMP TABLE free_cells AS
            WITH RECURSIVE cells(idx) AS (VALUES(0) UNION ALL SELECT idx+1 FROM cells WHERE idx<356)
            SELECT idx, row_number() OVER (ORDER BY idx) AS seq FROM cells
            WHERE NOT EXISTS (SELECT 1 FROM district WHERE region_id='wangting' AND cell_index=idx);
        WITH extra AS (
            SELECT id, row_number() OVER (ORDER BY id) AS seq FROM district
            WHERE region_id='wangting' AND cell_index IS NULL
        )
        UPDATE district SET cell_index=free_cells.idx
        FROM extra JOIN free_cells USING(seq) WHERE district.id=extra.id;
        INSERT INTO district (region_id, name, drawn, vertices, cell_index)
            SELECT 'wangting', printf('航区 %03d', idx+1), 0, '[]', idx FROM free_cells
            WHERE EXISTS (SELECT 1 FROM star_region WHERE region_id='wangting')
              AND NOT EXISTS (SELECT 1 FROM district WHERE region_id='wangting' AND cell_index=idx);
        DROP TABLE free_cells;
    """),
    (30, """
        -- 王庭以外的七个星区。每区独立编号，保留已命名的航区资料。
        BEGIN;
        CREATE TEMP TABLE district_plan (region_id TEXT PRIMARY KEY, total INTEGER);
        INSERT INTO district_plan VALUES
            ('panshi',247), ('yinhang',544), ('xuanwo',102), ('bianjing',155),
            ('yunxiao',302), ('andong',206), ('shaowei',124);
        WITH numbered AS (
            SELECT id, row_number() OVER (PARTITION BY region_id ORDER BY id)-1 AS idx
            FROM district WHERE region_id IN (SELECT region_id FROM district_plan)
        )
        UPDATE district SET vertices='[]', drawn=0, cell_index=numbered.idx
        FROM numbered WHERE district.id=numbered.id;
        WITH RECURSIVE cells(rid, idx, total) AS (
            SELECT region_id, 0, total FROM district_plan JOIN star_region USING(region_id)
            UNION ALL SELECT rid, idx+1, total FROM cells WHERE idx+1 < total
        )
        INSERT INTO district (region_id, name, drawn, vertices, cell_index)
            SELECT rid, printf('航区 %03d', idx+1), 0, '[]', idx FROM cells
            WHERE NOT EXISTS (SELECT 1 FROM district WHERE region_id=rid AND cell_index=idx);
        UPDATE star_region
            SET stats=json_array(json_object('label','航区','value',CAST(p.total AS TEXT),
                                             'detail',json_object('type','sidebar')))
            FROM district_plan p WHERE star_region.region_id=p.region_id
            AND (stats IS NULL OR stats='' OR stats='[]');
        DROP TABLE district_plan;
    """),
    (31, """
        BEGIN;
        ALTER TABLE star ADD COLUMN diameter TEXT NOT NULL DEFAULT '';
        ALTER TABLE planet ADD COLUMN structure TEXT NOT NULL DEFAULT '';
        ALTER TABLE satellite ADD COLUMN structure TEXT NOT NULL DEFAULT '';
        -- 内侧行星数量决定带区位置，同一空隙中可以有多条不同材质的带。
        CREATE TABLE asteroid_belt (
            id INTEGER PRIMARY KEY,
            world_id INTEGER NOT NULL REFERENCES world(id) ON DELETE CASCADE,
            name TEXT NOT NULL DEFAULT '',
            material TEXT NOT NULL,
            inner_planets INTEGER NOT NULL CHECK(inner_planets >= 0),
            width INTEGER NOT NULL CHECK(width BETWEEN 1 AND 100),
            density INTEGER NOT NULL CHECK(density BETWEEN 1 AND 100)
        );
        CREATE INDEX idx_belt_world ON asteroid_belt(world_id);
    """),
]
