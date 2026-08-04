"""航区 数据模型"""
import json
from app.database import get_db
from ._helpers import row_to_dict


def district_get_by_region(region_id: str):
    """获取某个星区下的所有航区"""
    db = get_db()
    rows = db.execute("SELECT * FROM district WHERE region_id = ? ORDER BY id", (region_id,)).fetchall()
    return [row_to_dict(r) for r in rows]

def district_get_all():
    """获取所有航区（按 region_id 分组）"""
    db = get_db()
    rows = db.execute("SELECT * FROM district ORDER BY id").fetchall()
    result = {}
    for r in rows:
        d = row_to_dict(r)
        result.setdefault(d['region_id'], []).append(d)
    return result

def district_save(region_id: str, name: str, drawn: bool, vertices: list):
    """创建或更新航区"""
    db = get_db()
    v = json.dumps(vertices, ensure_ascii=False)
    db.execute("""INSERT INTO district (region_id, name, drawn, vertices)
                  VALUES (?,?,?,?)
                  ON CONFLICT(region_id, name) DO UPDATE SET
                  drawn=excluded.drawn, vertices=excluded.vertices,
                  updated_at=datetime('now')""",
               (region_id, name, int(drawn), v))
    db.commit()

def district_delete(region_id: str, name: str):
    """删除航区"""
    db = get_db()
    db.execute("DELETE FROM district WHERE region_id=? AND name=?", (region_id, name))
    db.commit()
