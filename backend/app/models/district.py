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

def district_save(region_id: str, name: str, drawn: bool, vertices: list,
                  capital: str = None, inner_worlds: str = None,
                  outer_worlds: str = None, inhabited_worlds: str = None,
                  other_worlds: str = None, population: str = None,
                  description: str = None):
    """创建或更新航区"""
    db = get_db()
    v = json.dumps(vertices, ensure_ascii=False)

    # 构建动态 SET 子句
    sets = ["drawn=excluded.drawn", "vertices=excluded.vertices", "updated_at=datetime('now')"]
    params: list = [region_id, name, int(drawn), v]

    extra_cols = ""
    extra_vals = ""
    if capital is not None:
        extra_cols += ", capital"
        extra_vals += ", ?"
        sets.append("capital=excluded.capital")
        params.append(capital)
    if inner_worlds is not None:
        extra_cols += ", inner_worlds"
        extra_vals += ", ?"
        sets.append("inner_worlds=excluded.inner_worlds")
        params.append(inner_worlds)
    if outer_worlds is not None:
        extra_cols += ", outer_worlds"
        extra_vals += ", ?"
        sets.append("outer_worlds=excluded.outer_worlds")
        params.append(outer_worlds)
    if inhabited_worlds is not None:
        extra_cols += ", inhabited_worlds"
        extra_vals += ", ?"
        sets.append("inhabited_worlds=excluded.inhabited_worlds")
        params.append(inhabited_worlds)
    if other_worlds is not None:
        extra_cols += ", other_worlds"
        extra_vals += ", ?"
        sets.append("other_worlds=excluded.other_worlds")
        params.append(other_worlds)
    if population is not None:
        extra_cols += ", population"
        extra_vals += ", ?"
        sets.append("population=excluded.population")
        params.append(population)
    if description is not None:
        extra_cols += ", description"
        extra_vals += ", ?"
        sets.append("description=excluded.description")
        params.append(description)

    db.execute(f"""INSERT INTO district (region_id, name, drawn, vertices{extra_cols})
                  VALUES (?,?,?,?{extra_vals})
                  ON CONFLICT(region_id, name) DO UPDATE SET
                  {', '.join(sets)}""", params)
    db.commit()

def district_delete(region_id: str, name: str):
    """删除航区"""
    db = get_db()
    db.execute("DELETE FROM district WHERE region_id=? AND name=?", (region_id, name))
    db.commit()
