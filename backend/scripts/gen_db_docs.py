"""从数据库生成 doc/database.html（表结构 + API 一览）

用法：
    cd backend && python scripts/gen_db_docs.py

为什么要有这个脚本：手写的数据库文档会随迁移腐烂（旧版还在介绍已删除的 overview 表、
district.kind 列和 world.district_name 列）。这里直接读 PRAGMA，表结构永远和 belka.db 一致；
表的中文说明与对应 API 写在下面的 TABLE_META 里，加表/加接口时补两条即可。
"""
import html
import sqlite3
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app.config import Config

OUT_PATH = Path(__file__).resolve().parents[2] / 'doc' / 'database.html'

# 表 → (一句话说明, 备注, 该表对应的 API)
TABLE_META = {
    'star_region': (
        '星区 —— 多边形顶点 + 结构化介绍',
        'vertices / stats / sections 均为 JSON 文本',
        [('GET', '/api/regions'), ('GET', '/api/regions/:id'), ('PUT', '/api/regions/:id'),
         ('DELETE', '/api/regions/:id')],
    ),
    'district': (
        '航区 —— 八个内置星区使用三维空间块，自建星区可绘制多边形',
        'cell_index 是星区内从 0 开始的空间块编号。生成种子取各星区的航区数。drawn 和 vertices 只记录手绘平面边界。'
        '改名时 previous_name 传原名称，name 传新名称。所属世界随航区改名，空间块编号不变。',
        [('GET', '/api/districts'), ('GET', '/api/regions/:id/districts'),
         ('PUT', '/api/regions/:id/districts'), ('DELETE', '/api/regions/:id/districts/:name')],
    ),
    'route': (
        '航道 —— 归属于星区，开放折线',
        'v18 从 district 表拆出，与航区结构相同但无多边形填充',
        [('GET', '/api/routes'), ('GET', '/api/regions/:id/routes'),
         ('PUT', '/api/regions/:id/routes'), ('DELETE', '/api/regions/:id/routes/:name')],
    ),
    'world': (
        '世界（恒星系）—— 归属于航区，带摆放坐标',
        'position 保存 [x, y, z]，兼容 [x, z]，null 表示尚未放置。新建时 previous_name 传 null，改名时传原名称。',
        [('GET', '/api/worlds'), ('PUT', '/api/worlds'),
         ('PUT', '/api/worlds/:region/:owner/:name/position'), ('DELETE', '/api/worlds/:region/:owner/:name')],
    ),
    'star': (
        '恒星 —— 世界子表',
        'star_type 可选 O/B/A/F/G/K/M/WD/NS/BH，diameter 保留输入的直径与单位。',
        [],
    ),
    'asteroid_belt': (
        '小行星带 —— 世界子表',
        'inner_planets 对应 API 的 after，表示内侧行星数量。width 和 density 的取值范围均为 1–100。',
        [],
    ),
    'planet': (
        '行星 —— 世界子表',
        'species 为 JSON 数组，structure 保存人工构造体类型。随 world 保存时整体重建。',
        [],
    ),
    'satellite': (
        '卫星 —— 行星子表',
        'structure 保存人工构造体类型。随 world 保存时整体重建。',
        [],
    ),
    'city': (
        '城市 —— 行星 / 卫星共用',
        "owner_type: 'planet' | 'satellite'，owner_id 指向对应行（无外键）",
        [],
    ),
    'nation': (
        '国家 —— 星区之上的一层势力多边形',
        'star_region.nation_id 指向 nation_id',
        [('GET', '/api/nations'), ('GET', '/api/nations/:id'), ('PUT', '/api/nations/:id'),
         ('DELETE', '/api/nations/:id')],
    ),
    'geography': (
        '地理自然 —— M34 星系、八大星区总览等长文条目',
        'stats / sections 为 JSON 文本',
        [('GET', '/api/geography'), ('GET', '/api/geography/:id')],
    ),
    'species': (
        '物种库条目',
        'data 为 JSON（{stats, sections}）；category 决定侧栏分类',
        [('GET', '/api/species'), ('GET', '/api/species/:id'), ('POST', '/api/species'),
         ('PUT', '/api/species/:id'), ('DELETE', '/api/species/:id')],
    ),
    'archive_doc': (
        '大书库文章 —— 以关键字组织，无分类层级',
        'keywords 为 JSON 数组；正文含 "# 标题" 时前端按编制表卡片渲染',
        [('GET', '/api/archive-docs'), ('GET', '/api/archive-docs/:id'),
         ('POST', '/api/archive-docs'), ('PUT', '/api/archive-docs/:id'),
         ('DELETE', '/api/archive-docs/:id'), ('GET', '/api/archive-keywords')],
    ),
    'gallery': (
        '画廊作品',
        'thumb_url 为空时列表回退用原图',
        [('GET', '/api/gallery'), ('GET', '/api/gallery/:id'), ('POST', '/api/gallery'),
         ('PUT', '/api/gallery/:id'), ('DELETE', '/api/gallery/:id'),
         ('GET', '/api/gallery-categories')],
    ),
    'character_profile': (
        '角色 —— 整份 CharacterDetail 存 data 字段',
        'JSON: {portraits[], basic{}, sections[], appendix?, equipment[], timeline[], quotes[]}',
        [('GET', '/api/characters'), ('GET', '/api/characters/:id'),
         ('PUT', '/api/characters/:id'), ('DELETE', '/api/characters/:id')],
    ),
}

# 以 JSON 文本存储的列（文档里标成 JSON，方便前端/脚本知道要 parse）
JSON_COLUMNS = {
    'star_region': {'vertices', 'stats', 'sections'},
    'district': {'vertices'},
    'route': {'vertices'},
    'nation': {'vertices'},
    'geography': {'stats', 'sections'},
    'species': {'data'},
    'archive_doc': {'keywords'},
    'character_profile': {'data'},
    'planet': {'species'},
    'satellite': {'species'},
    'world': {'position'},
}

# 早期版本遗留、当前代码不再读写的表（保留数据，不删表）
LEGACY = {
    'character': '早期角色表，已由 character_profile 取代',
    'character_relation': '角色关系表，接口未实现',
    'map_layer': '早期画布图层表，已由 district/route 取代',
    'story': '故事模块，未实现',
    'world_setting': '世界观设定，已并入 archive_doc',
}

CSS = """
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { background: #0a1622; color: #c0d8e8; font-family: 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif; padding: 40px; }
  h1 { color: #e8f4ff; font-size: 28px; letter-spacing: 0.08em; margin-bottom: 8px; }
  .sub { color: rgba(6,182,212,0.5); font-size: 13px; margin-bottom: 30px; letter-spacing: 0.06em; }
  .sub code { color: rgba(103,232,249,0.8); }
  .table-card { background: rgba(6,182,212,0.04); border: 1px solid rgba(6,182,212,0.15); border-radius: 12px; padding: 20px; margin-bottom: 24px; }
  .table-card h2 { color: #67e8f9; font-size: 18px; letter-spacing: 0.06em; margin-bottom: 4px; display: flex; align-items: baseline; gap: 10px; }
  .table-card .rows { color: rgba(6,182,212,0.4); font-size: 11px; margin-bottom: 14px; }
  .badge { font-size: 10px; letter-spacing: 0.08em; color: #fbbf24; border: 1px solid rgba(251,191,36,0.35); border-radius: 999px; padding: 1px 8px; }
  .cols { display: grid; grid-template-columns: auto 1fr 120px; gap: 4px 20px; font-size: 13px; }
  .cols .head { color: rgba(6,182,212,0.35); font-size: 10px; letter-spacing: 0.08em; text-transform: uppercase; padding-bottom: 6px; border-bottom: 1px solid rgba(6,182,212,0.1); }
  .cols .col-name { color: #e0eef8; font-family: 'Consolas', monospace; letter-spacing: 0.03em; }
  .cols .col-type { color: rgba(180,210,230,0.5); font-family: 'Consolas', monospace; }
  .cols .col-pk { color: #fbbf24; font-size: 10px; letter-spacing: 0.06em; }
  .api { margin-top: 12px; padding-top: 10px; border-top: 1px solid rgba(6,182,212,0.08); }
  .api .ep { display: inline-flex; gap: 6px; margin: 3px 12px 3px 0; font-size: 12px; font-family: 'Consolas', monospace; }
  .api .method { color: #67e8f9; font-weight: 600; min-width: 44px; }
  .api .path { color: rgba(200,225,240,0.55); }
  .note { font-size: 11px; color: rgba(6,182,212,0.35); margin-top: 8px; line-height: 1.6; }
  .legacy { border-color: rgba(251,191,36,0.18); background: rgba(251,191,36,0.03); }
  .legacy h2 { color: rgba(251,191,36,0.8); }
"""


def column_rows(conn: sqlite3.Connection, table: str) -> list[str]:
    """生成一行的三列 HTML；外键从 PRAGMA foreign_key_list 取"""
    fks = {fk['from']: (fk['table'], fk['to']) for fk in conn.execute(f'PRAGMA foreign_key_list("{table}")')}
    json_cols = JSON_COLUMNS.get(table, set())
    rows = []
    for cid, name, ctype, notnull, default, pk in conn.execute(f'PRAGMA table_info("{table}")'):
        key = ''
        if pk:
            key = 'PK'
        if name in fks:
            tgt_table, tgt_col = fks[name]
            key = f'FK → {tgt_table}.{tgt_col}'
        type_txt = ctype or ''
        if name in json_cols:
            type_txt = f'{type_txt} (JSON)'
        extra = ''
        if default is not None:
            extra = f' default {default}'
        rows.append(
            f'    <div class="col-name">{html.escape(name)}</div>'
            f'<div class="col-type">{html.escape(type_txt)}{html.escape(extra)}</div>'
            f'<div class="col-pk">{html.escape(key)}</div>'
        )
    return rows


def table_card(conn: sqlite3.Connection, table: str) -> str:
    count = conn.execute(f'SELECT COUNT(*) FROM "{table}"').fetchone()[0]
    legacy = table in LEGACY
    desc, note, endpoints = (LEGACY[table], '', []) if legacy else TABLE_META.get(table, ('', '', []))

    parts = [f'<div class="table-card{" legacy" if legacy else ""}">']
    badge = '<span class="badge">遗留</span>' if legacy else ''
    parts.append(f'  <h2>{html.escape(table)}{badge}</h2>')
    parts.append(f'  <div class="rows">{html.escape(desc)} &middot; {count} rows</div>')
    parts.append('  <div class="cols">')
    parts.append('    <div class="head">列</div><div class="head">类型</div><div class="head">键</div>')
    parts.extend(column_rows(conn, table))
    parts.append('  </div>')
    if note:
        parts.append(f'  <div class="note">{html.escape(note)}</div>')
    if endpoints:
        eps = ''.join(
            f'<span class="ep"><span class="method">{m}</span>'
            f'<span class="path">{html.escape(p)}</span></span>'
            for m, p in endpoints
        )
        parts.append(f'  <div class="api">{eps}</div>')
    parts.append('</div>')
    return '\n'.join(parts)


def main() -> None:
    conn = sqlite3.connect(Config.DATABASE)
    conn.row_factory = sqlite3.Row

    tables = [r[0] for r in conn.execute(
        "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")
        if not r[0].startswith('sqlite_') and r[0] != 'schema_version']
    version = conn.execute('SELECT MAX(version) FROM schema_version').fetchone()[0] or 0

    # 有元数据的表在前（按定义顺序），其余按名字排在后面
    ordered = [t for t in TABLE_META if t in tables]
    ordered += [t for t in tables if t not in ordered and t not in LEGACY]
    ordered += [t for t in LEGACY if t in tables]

    cards = '\n'.join(table_card(conn, t) for t in ordered)
    conn.close()

    doc = f"""<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<title>Belka 数据库文档</title>
<style>{CSS}</style>
</head>
<body>

<h1>Belka Database Schema</h1>
<div class="sub">SQLite &middot; <code>{html.escape(Path(Config.DATABASE).name)}</code> &middot; WAL &middot; 迁移至 v{version}
 &middot; 由 <code>backend/scripts/gen_db_docs.py</code> 生成，勿手改</div>

{cards}

</body>
</html>
"""
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(doc, encoding='utf-8')
    print(f'Done: {len(ordered)} tables -> {OUT_PATH}')


if __name__ == '__main__':
    main()
