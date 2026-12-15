"""灌库时与前端离线星图共用边界路径。"""
import json
from app.config import MAP_DIR


def load_district_counts():
    return json.loads((MAP_DIR / 'districtCounts.json').read_text(encoding='utf-8'))


def load_region_borders():
    path = MAP_DIR / 'regionBorders.json'
    data = json.loads(path.read_text(encoding='utf-8'))
    paths = data['paths']
    outlines = {}
    for region_id, keys in data['regions'].items():
        # 负号表示沿邻区的反方向走。共享端点只写一次。
        arcs = [paths[key[1:]][::-1] if key.startswith('-') else paths[key] for key in keys]
        for i, arc in enumerate(arcs):
            if arc[0] != arcs[i - 1][-1]:
                raise ValueError(f'{region_id} 的路径 {keys[i]} 起点与上一段不一致')
        outlines[region_id] = [p for arc in arcs for p in arc[:-1]]
    return outlines
