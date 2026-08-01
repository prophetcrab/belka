"""星区/航区/世界/国家 数据模型"""
import json
from app.database import get_db


# ═══════════════════════════════════════════
# 国家
# ═══════════════════════════════════════════
def nation_get_all():
    db = get_db()
    rows = db.execute("SELECT * FROM nation ORDER BY id").fetchall()
    return [_nation_to_dict(r) for r in rows]

def nation_get(nation_id: str):
    db = get_db()
    row = db.execute("SELECT * FROM nation WHERE nation_id = ?", (nation_id,)).fetchone()
    return _nation_to_dict(row) if row else None

def nation_save(nation_id: str, name: str, vertices: list, color: str = '#818cf8'):
    db = get_db()
    v = json.dumps(vertices, ensure_ascii=False)
    existing = db.execute("SELECT id FROM nation WHERE nation_id = ?", (nation_id,)).fetchone()
    if existing:
        db.execute("UPDATE nation SET name=?, vertices=?, color=?, updated_at=datetime('now') WHERE nation_id=?",
                   (name, v, color, nation_id))
    else:
        db.execute("INSERT INTO nation (nation_id, name, vertices, color) VALUES (?,?,?,?)",
                   (nation_id, name, v, color))
    db.commit()

def nation_delete(nation_id: str):
    db = get_db()
    db.execute("DELETE FROM nation WHERE nation_id = ?", (nation_id,))
    db.commit()

def _nation_to_dict(row) -> dict:
    d = dict(row)
    if d.get('vertices'):
        try: d['vertices'] = json.loads(d['vertices'])
        except json.JSONDecodeError: pass
    return d


# ═══════════════════════════════════════════
# 星区
# ═══════════════════════════════════════════
def region_get_all():
    db = get_db()
    rows = db.execute("SELECT * FROM star_region ORDER BY id").fetchall()
    return [_row_to_dict(r) for r in rows]

def region_get(region_id: str):
    db = get_db()
    row = db.execute("SELECT * FROM star_region WHERE region_id = ?", (region_id,)).fetchone()
    return _row_to_dict(row) if row else None

def region_get_by_nation(nation_id: str):
    db = get_db()
    rows = db.execute("SELECT * FROM star_region WHERE nation_id = ? ORDER BY id", (nation_id,)).fetchall()
    return [_row_to_dict(r) for r in rows]

def region_save(region_id: str, name: str, vertices: list, subtitle: str = None, description: str = None, stats: list = None, sections: list = None, nation_id: str = None, color: str = None):
    db = get_db()
    existing = db.execute("SELECT id FROM star_region WHERE region_id = ?", (region_id,)).fetchone()
    v = json.dumps(vertices, ensure_ascii=False)
    if existing:
        # 只更新提供的字段，不覆盖已有结构化数据
        sets = ["name=?", "vertices=?", "updated_at=datetime('now')"]
        params = [name, v]
        if subtitle is not None:
            sets.append("subtitle=?"); params.append(subtitle)
        if description is not None:
            sets.append("description=?"); params.append(description)
        if stats is not None:
            sets.append("stats=?"); params.append(json.dumps(stats, ensure_ascii=False))
        if sections is not None:
            sets.append("sections=?"); params.append(json.dumps(sections, ensure_ascii=False))
        if nation_id is not None:
            sets.append("nation_id=?"); params.append(nation_id)
        if color is not None:
            sets.append("color=?"); params.append(color)
        params.append(region_id)
        db.execute(f"UPDATE star_region SET {', '.join(sets)} WHERE region_id=?", params)
    else:
        db.execute("INSERT INTO star_region (region_id, name, subtitle, description, stats, sections, vertices, nation_id, color) VALUES (?,?,?,?,?,?,?,?,?)",
                   (region_id, name, subtitle or '', description or '',
                    json.dumps(stats or [], ensure_ascii=False),
                    json.dumps(sections or [], ensure_ascii=False), v,
                    nation_id or '', color or ''))
    db.commit()

def region_delete(region_id: str):
    db = get_db()
    db.execute("DELETE FROM star_region WHERE region_id = ?", (region_id,))
    db.commit()


# ═══════════════════════════════════════════
# 航区/航道
# ═══════════════════════════════════════════
def district_get_by_region(region_id: str):
    db = get_db()
    rows = db.execute("SELECT * FROM district WHERE region_id = ? ORDER BY id", (region_id,)).fetchall()
    return [_row_to_dict(r) for r in rows]

def district_get_all():
    db = get_db()
    rows = db.execute("SELECT * FROM district ORDER BY id").fetchall()
    result = {}
    for r in rows:
        d = _row_to_dict(r)
        result.setdefault(d['region_id'], []).append(d)
    return result

def district_save(region_id: str, name: str, kind: str, drawn: bool, vertices: list):
    db = get_db()
    v = json.dumps(vertices, ensure_ascii=False)
    db.execute("""INSERT INTO district (region_id, name, kind, drawn, vertices)
                  VALUES (?,?,?,?,?)
                  ON CONFLICT(region_id, name) DO UPDATE SET
                  kind=excluded.kind, drawn=excluded.drawn, vertices=excluded.vertices,
                  updated_at=datetime('now')""",
               (region_id, name, kind, int(drawn), v))
    db.commit()

def district_delete(region_id: str, name: str):
    db = get_db()
    db.execute("DELETE FROM district WHERE region_id=? AND name=?", (region_id, name))
    db.commit()


# ═══════════════════════════════════════════
# 世界
# ═══════════════════════════════════════════
def world_get_all():
    db = get_db()
    rows = db.execute("SELECT * FROM world ORDER BY id").fetchall()
    return [_world_assemble(r) for r in rows]

def world_get_by_region(region_id: str):
    db = get_db()
    rows = db.execute("SELECT * FROM world WHERE region_id = ? ORDER BY id", (region_id,)).fetchall()
    return [_world_assemble(r) for r in rows]

def world_save(data: dict):
    """data: { region_id, district_name, name, position, stars, planets, affiliation, description }"""
    db = get_db()
    rid = data['region_id']
    dname = data['district_name']
    name = data['name']
    pos = json.dumps(data.get('position', [0, 0]), ensure_ascii=False)
    aff = data.get('affiliation', '')
    desc = data.get('description', '')

    # upsert world
    existing = db.execute(
        "SELECT id FROM world WHERE region_id=? AND district_name=? AND name=?",
        (rid, dname, name)).fetchone()
    if existing:
        wid = existing['id']
        db.execute("UPDATE world SET position=?, affiliation=?, description=?, updated_at=datetime('now') WHERE id=?",
                   (pos, aff, desc, wid))
    else:
        cur = db.execute(
            "INSERT INTO world (region_id, district_name, name, position, affiliation, description) VALUES (?,?,?,?,?,?)",
            (rid, dname, name, pos, aff, desc))
        wid = cur.lastrowid

    # 清空旧子数据
    db.execute("DELETE FROM city WHERE owner_type='satellite' AND owner_id IN (SELECT s.id FROM satellite s JOIN planet p ON s.planet_id=p.id WHERE p.world_id=?)", (wid,))
    db.execute("DELETE FROM satellite WHERE planet_id IN (SELECT id FROM planet WHERE world_id=?)", (wid,))
    db.execute("DELETE FROM city WHERE owner_type='planet' AND owner_id IN (SELECT id FROM planet WHERE world_id=?)", (wid,))
    db.execute("DELETE FROM planet WHERE world_id=?", (wid,))
    db.execute("DELETE FROM star WHERE world_id=?", (wid,))

    # 插入恒星
    for s in data.get('stars', []):
        db.execute("INSERT INTO star (world_id, name, star_type, color) VALUES (?,?,?,?)",
                   (wid, s.get('name', ''), s.get('type', 'G'), s.get('color', '#ffcc44')))

    # 插入行星
    for p in data.get('planets', []):
        cur = db.execute(
            "INSERT INTO planet (world_id, name, planet_type, diameter, temp_range, habitability, magic_density, magic_attribute, species, population, city_type, affiliation, description) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)",
            (wid, p.get('name', ''), p.get('type', '岩石'), p.get('diameter', ''),
             p.get('tempRange', ''), p.get('habitability', ''),
             p.get('magicDensity', ''), p.get('magicAttribute', ''),
             json.dumps(p.get('species', []), ensure_ascii=False),
             p.get('population', ''), p.get('cityType', ''),
             p.get('affiliation', ''), p.get('description', '')))
        pid = cur.lastrowid
        _save_cities(db, 'planet', pid, p.get('cities', []))
        _save_satellites(db, pid, p.get('satellites', []))

    db.commit()

def world_delete(region_id: str, district_name: str, name: str):
    db = get_db()
    w = db.execute("SELECT id FROM world WHERE region_id=? AND district_name=? AND name=?",
                   (region_id, district_name, name)).fetchone()
    if w:
        wid = w['id']
        db.execute("DELETE FROM city WHERE owner_type='satellite' AND owner_id IN (SELECT s.id FROM satellite s JOIN planet p ON s.planet_id=p.id WHERE p.world_id=?)", (wid,))
        db.execute("DELETE FROM satellite WHERE planet_id IN (SELECT id FROM planet WHERE world_id=?)", (wid,))
        db.execute("DELETE FROM city WHERE owner_type='planet' AND owner_id IN (SELECT id FROM planet WHERE world_id=?)", (wid,))
        db.execute("DELETE FROM planet WHERE world_id=?", (wid,))
        db.execute("DELETE FROM star WHERE world_id=?", (wid,))
        db.execute("DELETE FROM world WHERE id=?", (wid,))
    db.commit()


# ═══════════════════════════════════════════
# helpers
# ═══════════════════════════════════════════
def _row_to_dict(row) -> dict:
    d = dict(row)
    for field in ('vertices', 'stats', 'sections'):
        if d.get(field):
            try: d[field] = json.loads(d[field])
            except json.JSONDecodeError: pass
    return d

def _world_assemble(w) -> dict:
    """将 world 行 + 子表数据拼装为嵌套 JSON"""
    db = get_db()
    d = dict(w)
    d['position'] = json.loads(d['position']) if d.get('position') else [0, 0]
    d.pop('stars', None)
    d.pop('planets', None)

    # 恒星
    stars = db.execute("SELECT name, star_type AS type, color FROM star WHERE world_id=? ORDER BY id", (d['id'],)).fetchall()
    d['stars'] = [dict(s) for s in stars]

    # 行星
    planets = db.execute("SELECT * FROM planet WHERE world_id=? ORDER BY id", (d['id'],)).fetchall()
    d['planets'] = []
    for p in planets:
        pd = dict(p)
        pd['type'] = pd.pop('planet_type', '岩石')
        pd['tempRange'] = pd.pop('temp_range', '')
        pd['cityType'] = pd.pop('city_type', '')
        pd['magicDensity'] = pd.pop('magic_density', '')
        pd['magicAttribute'] = pd.pop('magic_attribute', '')
        pd['species'] = json.loads(pd['species']) if pd.get('species') else []
        pd['cities'] = _load_cities(db, 'planet', pd['id'])
        pd['satellites'] = _load_satellites(db, pd['id'])
        pd.pop('id', None); pd.pop('world_id', None)
        d['planets'].append(pd)

    d.pop('id', None)
    return d

def _save_satellites(db, planet_id: int, satellites: list):
    for sat in satellites:
        cur = db.execute(
            "INSERT INTO satellite (planet_id, name, satellite_type, diameter, temp_range, habitability, magic_density, magic_attribute, species, population, city_type, affiliation, description) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
            (planet_id, sat.get('name', ''), sat.get('type', '岩石'), sat.get('diameter', ''),
             sat.get('tempRange', ''), sat.get('habitability', ''),
             sat.get('magicDensity', ''), sat.get('magicAttribute', ''),
             json.dumps(sat.get('species', []), ensure_ascii=False),
             sat.get('population', ''), sat.get('cityType', ''),
             sat.get('affiliation', ''), sat.get('description', '')))
        _save_cities(db, 'satellite', cur.lastrowid, sat.get('cities', []))

def _save_cities(db, owner_type: str, owner_id: int, cities: list):
    for c in cities:
        db.execute("INSERT INTO city (owner_type, owner_id, name, population, affiliation, description) VALUES (?,?,?,?,?,?)",
                   (owner_type, owner_id, c.get('name', ''), c.get('population', ''), c.get('affiliation', ''), c.get('description', '')))

def _load_satellites(db, planet_id: int) -> list:
    rows = db.execute("SELECT * FROM satellite WHERE planet_id=? ORDER BY id", (planet_id,)).fetchall()
    result = []
    for r in rows:
        sd = dict(r)
        sd['type'] = sd.pop('satellite_type', '岩石')
        sd['tempRange'] = sd.pop('temp_range', '')
        sd['cityType'] = sd.pop('city_type', '')
        sd['magicDensity'] = sd.pop('magic_density', '')
        sd['magicAttribute'] = sd.pop('magic_attribute', '')
        sd['species'] = json.loads(sd['species']) if sd.get('species') else []
        sd['cities'] = _load_cities(db, 'satellite', sd['id'])
        sd.pop('id', None); sd.pop('planet_id', None)
        result.append(sd)
    return result

def _load_cities(db, owner_type: str, owner_id: int) -> list:
    rows = db.execute(
        "SELECT name, population, affiliation, description FROM city WHERE owner_type=? AND owner_id=? ORDER BY id",
        (owner_type, owner_id)).fetchall()
    return [dict(r) for r in rows]
