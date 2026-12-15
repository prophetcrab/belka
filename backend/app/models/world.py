"""世界（恒星系）及其天体、带区与城市。"""
import json

from app.database import get_db


class WorldConflict(ValueError):
    pass


_WORLD_ID = "SELECT id FROM world WHERE region_id=? AND owner_name=? AND name=?"
_BODY_FIELDS = {
    'temp_range': 'tempRange', 'city_type': 'cityType',
    'magic_density': 'magicDensity', 'magic_attribute': 'magicAttribute',
}


def _children(db, table, parent_key, parents, owner_type=None):
    """表名和列名仅由模型指定，按父记录分批查询以兼容 SQLite 参数上限。"""
    ids = list(parents)
    for start in range(0, len(ids), 500):
        batch = ids[start:start + 500]
        slots = ','.join('?' for _ in batch)
        sql = f"SELECT * FROM {table} WHERE {parent_key} IN ({slots})"
        if owner_type:
            sql += " AND owner_type=?"
            batch.append(owner_type)
        for row in db.execute(sql + " ORDER BY id", batch):
            item = dict(row)
            yield parents[item.pop(parent_key)], item


def _load_bodies(db, table, parent_key, parents):
    bodies = {}
    for parent, body in _children(db, table, parent_key, parents):
        bodies[body.pop('id')] = body
        body['type'] = body.pop(table + '_type')
        for column, field in _BODY_FIELDS.items():
            body[field] = body.pop(column)
        body['species'] = json.loads(body.get('species') or '[]') or []
        body['cities'] = []
        if table == 'planet':
            body['satellites'] = []
        parent[table + 's'].append(body)

    # 行星和卫星各自分配主键，查城市时必须同时匹配归属类型。
    for body, city in _children(db, 'city', 'owner_id', bodies, table):
        city.pop('id')
        city.pop('owner_type')
        body['cities'].append(city)
    return bodies


def world_get_all(region_id: str | None = None):
    db = get_db()
    sql = "SELECT * FROM world"
    if region_id:
        sql += " WHERE region_id=?"
    worlds = {}
    for row in db.execute(sql + " ORDER BY id", (region_id,) if region_id else ()):
        record = dict(row)
        worlds[record.pop('id')] = record
        record['position'] = json.loads(record.get('position') or 'null')
        record.update(stars=[], planets=[], belts=[])

    for record, star in _children(db, 'star', 'world_id', worlds):
        star.pop('id')
        star['type'] = star.pop('star_type')
        record['stars'].append(star)
    for record, belt in _children(db, 'asteroid_belt', 'world_id', worlds):
        belt.pop('id')
        belt['after'] = belt.pop('inner_planets')
        record['belts'].append(belt)
    planets = _load_bodies(db, 'planet', 'world_id', worlds)
    _load_bodies(db, 'satellite', 'planet_id', planets)
    return list(worlds.values())


def world_move(region_id: str, owner_name: str, name: str, position: list) -> bool:
    """移动标记不重建子表，也不覆盖其他窗口刚编辑的资料。"""
    with get_db() as db:
        result = db.execute(
            """UPDATE world SET position=?, updated_at=datetime('now')
               WHERE region_id=? AND owner_name=? AND name=?""",
            (json.dumps(position), region_id, owner_name, name))
        return result.rowcount == 1


def _save_record(db, data):
    region_id, owner, name = data['region_id'], data['owner_name'], data['name']
    # 旧客户端按同名更新。编辑器新建显式传 null，改名时以原名称定位。
    previous = data.get('previous_name', name)
    existing = db.execute(_WORLD_ID, (region_id, owner, previous)).fetchone()
    if 'previous_name' in data and previous is not None and not existing:
        raise WorldConflict('原世界已被改名或删除，请刷新后重试')
    if previous != name and db.execute(_WORLD_ID, (region_id, owner, name)).fetchone():
        raise WorldConflict('该航区已有同名世界')

    # 编辑资料省略 position 时保留最新坐标，显式传 null 则清空位置。
    position = json.dumps(data['position']) if 'position' in data else None
    fields = (name, position, data.get('affiliation', ''), data.get('description', ''))
    if existing:
        db.execute(
            """UPDATE world SET name=?, position=coalesce(?, position), affiliation=?, description=?, updated_at=datetime('now')
               WHERE id=?""", (*fields, existing['id']))
        return existing['id']
    result = db.execute(
        "INSERT INTO world (region_id, owner_name, name, position, affiliation, description) VALUES (?,?,?,?,?,?)",
        (region_id, owner, *fields))
    return result.lastrowid


def clear_world_cities(db, world_id):
    # city 的归属是多态关联，需在删除行星触发外键级联前显式清理。
    db.execute(
        """DELETE FROM city WHERE owner_type='satellite' AND owner_id IN (
               SELECT s.id FROM satellite s JOIN planet p ON p.id=s.planet_id WHERE p.world_id=?
           )""", (world_id,))
    db.execute(
        "DELETE FROM city WHERE owner_type='planet' AND owner_id IN (SELECT id FROM planet WHERE world_id=?)",
        (world_id,))


def _save_body(db, table, parent_id, body):
    parent = 'world_id' if table == 'planet' else 'planet_id'
    values = {
        parent: parent_id, 'name': body.get('name', ''), table + '_type': body.get('type', '岩石'),
        'structure': body.get('structure', ''), 'diameter': body.get('diameter', ''),
        'habitability': body.get('habitability', ''), 'species': json.dumps(body.get('species', []), ensure_ascii=False),
        'population': body.get('population', ''), 'affiliation': body.get('affiliation', ''),
        'description': body.get('description', ''),
        **{column: body.get(field, '') for column, field in _BODY_FIELDS.items()},
    }
    slots = ','.join('?' for _ in values)
    result = db.execute(f"INSERT INTO {table} ({', '.join(values)}) VALUES ({slots})", tuple(values.values()))
    body_id = result.lastrowid
    db.executemany(
        "INSERT INTO city (owner_type, owner_id, name, population, affiliation, description) VALUES (?,?,?,?,?,?)",
        [(table, body_id, city.get('name', ''), city.get('population', ''),
          city.get('affiliation', ''), city.get('description', '')) for city in body.get('cities', [])])
    return body_id


def world_save(data: dict):
    with get_db() as db:
        db.execute('BEGIN IMMEDIATE')
        world_id = _save_record(db, data)
        clear_world_cities(db, world_id)
        db.execute("DELETE FROM planet WHERE world_id=?", (world_id,))
        db.execute("DELETE FROM star WHERE world_id=?", (world_id,))
        db.executemany(
            "INSERT INTO star (world_id, name, star_type, color, diameter) VALUES (?,?,?,?,?)",
            [(world_id, s.get('name', ''), s.get('type', 'G'), s.get('color', '#ffcc44'), s.get('diameter', ''))
             for s in data.get('stars', [])])
        planets = data.get('planets', [])
        for planet in planets:
            planet_id = _save_body(db, 'planet', world_id, planet)
            for moon in planet.get('satellites', []):
                _save_body(db, 'satellite', planet_id, moon)

        if 'belts' in data:
            db.execute("DELETE FROM asteroid_belt WHERE world_id=?", (world_id,))
            db.executemany(
                """INSERT INTO asteroid_belt (world_id, name, material, inner_planets, width, density)
                   VALUES (?,?,?,?,?,?)""",
                [(world_id, b.get('name', ''), b['material'], b['after'], b['width'], b['density'])
                 for b in data['belts']])
        else:
            # 旧客户端没有带区字段，行星减少时保留带区并限制在最外侧轨道。
            db.execute("UPDATE asteroid_belt SET inner_planets=min(inner_planets, ?) WHERE world_id=?",
                       (len(planets), world_id))


def world_delete(region_id: str, owner_name: str, name: str):
    with get_db() as db:
        db.execute('BEGIN IMMEDIATE')
        record = db.execute(_WORLD_ID, (region_id, owner_name, name)).fetchone()
        if record:
            clear_world_cities(db, record['id'])
            db.execute("DELETE FROM world WHERE id=?", (record['id'],))
