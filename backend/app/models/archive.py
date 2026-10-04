"""大书库文章数据模型 —— 以关键字组织，无分类层级"""
import json

from app.database import get_db


def get_all(keyword: str = None):
    """获取文章列表；给 keyword 时只返回包含该关键字的文章。
    关键字以 JSON 数组存储，用 LIKE 粗筛后在 Python 侧精确匹配。"""
    db = get_db()
    rows = db.execute("SELECT * FROM archive_doc ORDER BY id ASC").fetchall()
    items = [_parse(r) for r in rows]
    if keyword:
        items = [d for d in items if keyword in d['keywords']]
    return items


def get_by_id(doc_id: int):
    db = get_db()
    row = db.execute("SELECT * FROM archive_doc WHERE id = ?", (doc_id,)).fetchone()
    return _parse(row) if row else None


def keyword_index():
    """汇总全部关键字及出现次数，按次数降序"""
    counts: dict[str, int] = {}
    for d in get_all():
        for k in d['keywords']:
            counts[k] = counts.get(k, 0) + 1
    return [{'name': k, 'count': v} for k, v in sorted(counts.items(), key=lambda kv: (-kv[1], kv[0]))]


def create(code: str, title: str, keywords: list, excerpt: str = '', content: str = ''):
    db = get_db()
    cur = db.execute(
        "INSERT INTO archive_doc (code, title, keywords, excerpt, content) VALUES (?,?,?,?,?)",
        (code or '', title, json.dumps(keywords or [], ensure_ascii=False), excerpt or '', content or ''),
    )
    db.commit()
    return cur.lastrowid


def update(doc_id: int, **fields):
    """按需更新字段：code/title/keywords/excerpt/content"""
    db = get_db()
    sets, values = [], []
    if fields.get('code') is not None:
        sets.append("code = ?"); values.append(fields['code'])
    if fields.get('title') is not None:
        sets.append("title = ?"); values.append(fields['title'])
    if fields.get('keywords') is not None:
        sets.append("keywords = ?"); values.append(json.dumps(fields['keywords'], ensure_ascii=False))
    if fields.get('excerpt') is not None:
        sets.append("excerpt = ?"); values.append(fields['excerpt'])
    if fields.get('content') is not None:
        sets.append("content = ?"); values.append(fields['content'])
    if not sets:
        return False
    sets.append("updated_at = datetime('now')")
    values.append(doc_id)
    db.execute(f"UPDATE archive_doc SET {', '.join(sets)} WHERE id = ?", values)
    db.commit()
    return True


def delete(doc_id: int):
    db = get_db()
    db.execute("DELETE FROM archive_doc WHERE id = ?", (doc_id,))
    db.commit()


def _parse(row) -> dict:
    d = dict(row)
    try:
        d['keywords'] = json.loads(d.get('keywords') or '[]')
    except json.JSONDecodeError:
        d['keywords'] = []
    return d
