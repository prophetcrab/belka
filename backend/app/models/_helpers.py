"""模型通用辅助函数"""
import json


def row_to_dict(row) -> dict:
    """将 sqlite3.Row 转为 dict，并反序列化 JSON 字段"""
    d = dict(row)
    for field in ('vertices', 'stats', 'sections'):
        if d.get(field):
            try:
                d[field] = json.loads(d[field])
            except json.JSONDecodeError:
                pass
    return d
