"""航道 数据模型"""
import json
from app.database import get_db
from ._helpers import row_to_dict


def route_get_by_region(region_id: str):
    """获取某个星区下的所有航道"""
    db = get_db()
    rows = db.execute("SELECT * FROM route WHERE region_id = ? ORDER BY id", (region_id,)).fetchall()
    return [row_to_dict(r) for r in rows]

def route_get_all():
    """获取所有航道（按 region_id 分组）"""
    db = get_db()
    rows = db.execute("SELECT * FROM route ORDER BY id").fetchall()
    result = {}
    for r in rows:
        d = row_to_dict(r)
        result.setdefault(d['region_id'], []).append(d)
    return result

def route_save(region_id: str, name: str, drawn: bool, vertices: list):
    """创建或更新航道"""
    db = get_db()
    v = json.dumps(vertices, ensure_ascii=False)
    db.execute("""INSERT INTO route (region_id, name, drawn, vertices)
                  VALUES (?,?,?,?)
                  ON CONFLICT(region_id, name) DO UPDATE SET
                  drawn=excluded.drawn, vertices=excluded.vertices,
                  updated_at=datetime('now')""",
               (region_id, name, int(drawn), v))
    db.commit()

def route_delete(region_id: str, name: str):
    """删除航道"""
    db = get_db()
    db.execute("DELETE FROM route WHERE region_id=? AND name=?", (region_id, name))
    db.commit()
