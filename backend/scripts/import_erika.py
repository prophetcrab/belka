"""解析艾莉卡·凯恩·维拉莉丝.md 写入数据库"""
import re, sys, os, json
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from app import create_app
from app.database import get_db

FILE = r"D:\贝尔卡设定集\艾莉卡·凯恩·维拉莉丝.md"
NAME = os.path.splitext(os.path.basename(FILE))[0]

def parse():
    with open(FILE, 'r', encoding='utf-8') as f:
        text = f.read()

    # 去图片和注释
    text = re.sub(r'<!--.*?-->', '', text)
    text = re.sub(r'!\[\]\(.*?\)', '', text)

    # 按 ### 标题分段
    sections = {}
    parts = re.split(r'\n### ', text)
    for part in parts[1:]:
        m = re.match(r'([^\n]+)\n(.*)', part, re.S)
        if m:
            key = m.group(1).strip()
            val = m.group(2).strip()
            sections[key] = val

    basic = sections.get('角色基本信息', '')

    def find(pattern, text=basic, default=None):
        m = re.search(pattern, text)
        return m.group(1).strip() if m else default

    age = find(r'年龄[：:]\s*(\d+)')
    birth = find(r'出生[：:][^\d]*(\d+)')
    height = find(r'身.{0,2}[：:]\s*(\d+)')
    weight = find(r'体.{0,2}[：:]\s*(\d+)')
    measure = find(r'三.{0,2}[：:]\s*([\d\.\/]+)')
    mage_rank = find(r'魔导师等级[：:]\s*(.+)')
    magic_attr = find(r'魔.{0,2}属性[：:]\s*(.+)')
    magic_level = find(r'魔.{0,2}等级[：:]\s*(.+)')
    certs = find(r'职业等级认证[：:]\s*(.+)')

    # 军职
    roles = []
    rmatch = re.search(r'帝国军职务\s*\n-+\s*\n(.+?)(?=帝国军阶|---|\Z)', basic, re.S)
    if rmatch:
        roles = [l.strip() for l in rmatch.group(1).strip().split('\n') if l.strip()]

    ranks = []
    rk_match = re.search(r'帝国军阶[：:]\s*\n-+\s*\n(.+)', basic, re.S)
    if rk_match:
        ranks = [l.strip() for l in rk_match.group(1).strip().split('\n') if l.strip()]

    bio = sections.get('个人简介', '')

    combat = ''
    for k in sections:
        if '战斗' in k:
            combat = sections[k]
            break

    # 台词
    quotes_section = sections.get('角色对话/台词', '')
    quotes = []
    for part in quotes_section.split('---'):
        part = part.strip()
        if not part: continue
        # 去掉括号注释
        clean = re.sub(r'[（(][^)）]*[)）]', '', part)
        clean = clean.strip()
        if clean:
            quotes.append(clean)

    # 生平
    timeline = []
    tsec = ''
    for k in sections:
        if '生平' in k:
            tsec = sections[k]; break
    for line in tsec.split('\n'):
        m = re.match(r'王庭历(\d+)年[，,]?\s*(\d+)岁[，,]?\s*(.+)', line.strip())
        if m:
            timeline.append({'year': int(m.group(1)), 'age': int(m.group(2)), 'event': m.group(3).strip()})

    # 魔装
    eq = {'name': '', 'code': '', 'desc': '', 'components': []}
    for k, v in sections.items():
        if '魔装' in k:
            eq['name'] = k
            eq['code'] = k.split('/')[0].strip() if '/' in k else ''
            lines = v.split('\n')
            desc_lines = []
            comp_name = ''
            comp_buf = []
            for line in lines:
                ls = line.strip()
                if ls.startswith('#####'):
                    if comp_name:
                        eq['components'].append({'name': comp_name, 'desc': '\n'.join(comp_buf).strip()})
                    comp_name = ls.strip('#').strip()
                    comp_buf = []
                elif comp_name:
                    comp_buf.append(ls)
                elif ls and not ls.startswith('#'):
                    desc_lines.append(ls)
            if comp_name:
                eq['components'].append({'name': comp_name, 'desc': '\n'.join(comp_buf).strip()})
            eq['desc'] = '\n'.join(desc_lines).strip()
            break

    return {
        'name': NAME, 'age': int(age) if age else None,
        'birth_era': '王庭历', 'birth_year': int(birth) if birth else None,
        'height': float(height) if height else None, 'weight': float(weight) if weight else None,
        'measurements': measure, 'mage_rank': mage_rank, 'magic_attr': magic_attr,
        'magic_level': magic_level, 'certifications': certs,
        'military_roles': roles, 'military_ranks': ranks,
        'bio': bio, 'combat_style': combat, 'source_file': os.path.basename(FILE),
        'equipment': eq, 'quotes': quotes, 'timeline': timeline,
    }


def insert(data):
    app = create_app()
    with app.app_context():
        db = get_db()
        cols = ['name','age','birth_era','birth_year','height','weight','measurements',
                'mage_rank','magic_attr','magic_level','certifications','bio','combat_style','source_file']
        vals = [data[c] for c in cols]
        cols += ['military_roles','military_ranks']
        vals += ['\n'.join(data['military_roles']), '\n'.join(data['military_ranks'])]
        ph = ','.join(['?']*len(cols))
        cur = db.execute(f"INSERT INTO character_profile ({','.join(cols)}) VALUES ({ph})", vals)
        cid = cur.lastrowid
        eq = data['equipment']
        if eq['name']:
            db.execute("INSERT INTO character_equipment (character_id,name,code,description,components) VALUES (?,?,?,?,?)",
                       [cid, eq['name'], eq['code'], eq['desc'], json.dumps(eq['components'], ensure_ascii=False)])
        for q in data['quotes']:
            db.execute("INSERT INTO character_quote (character_id,quote_text) VALUES (?,?)", [cid, q])
        for i, ev in enumerate(data['timeline']):
            db.execute("INSERT INTO character_timeline (character_id,era,year,age,event,sort_order) VALUES (?,?,?,?,?,?)",
                       [cid, '王庭历', ev['year'], ev['age'], ev['event'], i])
        db.commit()
        print('OK char_id=%d timeline=%d equip=%d quotes=%d' % (cid, len(data['timeline']), 1 if eq['name'] else 0, len(data['quotes'])))


if __name__ == '__main__':
    insert(parse())
