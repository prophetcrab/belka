# Belka —— 个人 OC 世界观展示站

前后端分离的个人世界观站点：首页是一张可旋转的 3D 银河，八个星区直接画在星盘上，点击查看设定；侧栏进入骑士团、物种库、大书库、画廊，另有一个把星区/航区/航道/世界画到星图上的地图编辑器。

| 层面 | 技术 |
|------|------|
| 后端 | Flask 3 + Python 原生 `sqlite3`（无 ORM） |
| 前端 | React 19 + Vite 7 + TypeScript（strict） |
| 3D | Three.js + @react-three/fiber + @react-three/drei + @react-three/postprocessing |
| 样式 | Tailwind CSS 4（多数视觉细节用内联 style + CSS 变量） |

## 目录结构

```
Belka/
├── backend/
│   ├── app/
│   │   ├── __init__.py          # 应用工厂：CORS、中文 JSON、注册蓝图、/api/health
│   │   ├── config.py            # 配置（数据库路径）
│   │   ├── database.py          # 连接管理 + 增量迁移表 MIGRATIONS（v1→v28）
│   │   ├── models/              # 原生 SQL 封装：星区/航区/航道/世界/国家/物种/大书库/画廊/角色/地理
│   │   ├── routes/              # Blueprint，统一挂在 /api
│   │   └── utils/response.py    # 统一响应 {code, message, data}
│   ├── data/belka.db            # SQLite（WAL，已迁移到 v28，含全部内容）
│   ├── scripts/                 # 灌库与工具脚本（见下）
│   └── run.py                   # 启动入口，:5000
├── doc/database.html            # 数据库结构 + API 文档（由脚本生成，勿手改）
├── docs/贝尔卡编年史.md          # 从 34 篇大书库文章整理的年表与待校正清单
└── frontend/
    ├── public/                  # 角色立绘、画廊原图 + thumbs 缩略图、银河全景图
    └── src/
        ├── App.tsx              # 路由 + 覆盖层面板 + 扫屏转场
        ├── galaxy/              # 首页 3D 银河
        │   ├── GalaxyCanvas.tsx          # 画布、页面状态、图层开关
        │   ├── CameraController.tsx      # OrbitControls、构图偏移与俯视过渡
        │   ├── mapLayers.ts             # 图层、按星区筛选和数据读取
        │   ├── MapToolbar.tsx            # 右下「地图图层」与按星区筛选
        │   ├── RegionInfoPanel.tsx       # 星区信息浮层（数据卡 / 分区）
        │   ├── HangquSidebar.tsx         # 航区、航道侧栏
        │   ├── ReturnButton.tsx
        │   ├── GalaxyDisk.tsx / SkySphere.tsx  # 星盘、天空球、远景星空
        │   ├── skyField.ts / skyShaders.ts    # 深空星场、伴星系与背景星云
        │   ├── starField.ts / stellar.ts      # 固定种子星表、恒星光谱与权重
        │   ├── diffuseMap.ts / gasVolume.ts  # 弥散星光和三维气体密度
        │   ├── diskShaders.ts                 # 体积积分、恒星、星云和银心着色
        │   ├── StarRegions.tsx / MapShape.tsx # 星区数据与通用轮廓渲染
        │   ├── NavigationOverlay.tsx / WorldLayer.tsx  # 国界、航区、航道和世界
        │   └── utils.ts                  # 共享纹理工具
        ├── sidebar/             # 左侧 3D 玻璃侧栏（模块入口 + 子菜单）
        ├── pages/
        │   ├── HomePage.tsx              # 首页（侧栏 + 银河 + 王庭历时钟）
        │   ├── LibraryPage.tsx           # 大书库页面：状态、两块悬板、文件网格
        │   ├── library/                  # 大书库的零件
        │   │   ├── GlassPanel.tsx        # 3D 玻璃板外壳（拆两轴避免命中错位）
        │   │   ├── ReaderView.tsx        # 阅读视图（正文/标题层级/列表）
        │   │   ├── CardBlocks.tsx        # 「# 标题」正文 → 编制表卡片
        │   │   ├── styles.ts             # 页面级 CSS
        │   │   └── theme.ts              # 发丝线/字体/倾角常量
        │   ├── GalleryPage.tsx           # 画廊（网格 + 大图查看器）
        │   ├── DetailPanel.tsx           # 骑士团/势力详情面板（外壳 + 地理分支）
        │   ├── detail/                   # 详情面板的零件
        │   │   ├── MemberCard.tsx        # 成员头像卡与空位
        │   │   ├── RightPanelContent.tsx # 左侧选项 → 右侧内容分发
        │   │   ├── CharacterDetailPanel.tsx
        │   │   └── menuConfig.ts         # 各骑士团/势力的菜单结构
        │   ├── SpeciesPanel.tsx          # 物种库面板
        │   ├── CharacterDetailView.tsx   # 角色详情卡片
        │   ├── GeographyDetailView.tsx   # 地理自然条目
        │   └── regionEditor/             # 地图编辑器
        │       ├── RegionEditorPage.tsx  # 状态、绘制逻辑、布局
        │       ├── constants.ts          # 工具、图层、默认航区、面板配色
        │       ├── EditorScene.tsx       # 3D 编辑器场景
        │       ├── WorldEditorPopup.tsx / WorldPreviewPopup.tsx
        │       └── panels/               # 国家/星区/航区/航道 的左右面板与弹窗
        ├── data/                # 前端硬编码数据（骑士团编制、势力、游骑兵名单、星区兜底）
        ├── components/          # 王庭历时钟、转场、通用卡片
        └── types/
```

## 快速启动

后端（仓库根目录已有 `.venv`）：

```bash
cd backend
..\.venv\Scripts\python.exe run.py     # 或先 pip install -r requirements.txt 再用自己的解释器
# → http://localhost:5000   健康检查 /api/health
```

前端：

```bash
cd frontend
npm install
npm run dev            # → http://localhost:5173，/api 由 Vite 代理到 5000
npm run build          # tsc -b && vite build，先用它做类型检查
npm run test:galaxy    # 星表和三维密度场回归测试，需支持 --experimental-strip-types 的 Node.js（已验证 v24）
```

## 模块与入口

| 页面 | 路由 | 说明 |
|---|---|---|
| 银河首页 | `/` | 3D 星盘、星区详情、五个地图图层及航区和航道的独立筛选 |
| 大书库 | `/library` | 左板关键字索引、右板文章列表/阅读；`?doc=史·023` 可深链 |
| 画廊 | `/gallery` | 缩略图网格 + 大图查看器（缩放/旋转/翻转/拖拽/键盘） |
| 地图绘制 | `/mapdraw` | 国家/星区/航区/航道顶点绘制、世界摆放与编辑、自动保存 |
| 骑士团 / 物种库 | 覆盖层 | 由首页侧栏打开，不走路由 |

首页右上角是「王庭历」时钟：1 年 = 7 月 × 60 天 = 420 天，锚点 18035 年 1 月 1 日 ⇔ 2026-10-04。

## 银河视图与调参

拖动旋转，滚轮缩放。在「地图图层」中关闭星区可单独观察星盘。世界默认跟随航区或航道，手动切换后独立控制。两个筛选页签分别保存选择。

- `starField.ts` 把设定中的 50 万光年盘径映射到编辑器的 18 个单位。大多数星点取自指数盘，另有 1.7 万颗年轻星按旋臂强度分布在两条主臂和两条短臂中。修改旋臂时要同时检查星表的 `armAngle` 和 `diffuseMap.ts` 中的相位。
- `OUTER_RADII` 按方位定义薄盘边缘，`OUTER_SHEAR` 控制外缘随半径的偏转。星点和弥散光共用这些参数。部分外盘星点组成短支臂，使用独立的随机序列，以便调整外缘时保留内盘与银心的星位。
- 薄盘、厚盘、核球和星晕的空间分布参考 [ESA 的银河结构图](https://www.esa.int/de/media/anatomy-of-the-milky-way)。`stellar.ts` 按星族抽取[恒星类型](https://science.nasa.gov/universe/stars/types/)。[发射云、反射云、行星状星云与超新星遗迹](https://science.nasa.gov/mission/hubble/science/universe-uncovered/hubble-nebulae/)分别由热星电离区、散射光、壳层和激波亮边表现。为了能在全景下辨认，星云尺寸、光度和抽样比例都做了视觉压缩。
- 首页的远景用两处局部结构表现不同阶段的恒星形成。左上方的伴星系取材于[设定中 M34 星晕的恒星流](backend/scripts/seed_geography.py#L53)，假想它曾近距离掠过 M34。老恒星向两侧散开，富含气体的一端点缀着[潮汐尾中诞生的年轻星团](https://science.nasa.gov/missions/hubble/nasas-hubble-traces-string-of-pearls-star-clusters-in-galaxy-collisions/)。下方的星协参考 [NGC 3324 的气体空腔](https://science.nasa.gov/missions/webb/nasas-webb-reveals-cosmic-cliffs-glittering-landscape-of-star-birth/)，表现恒星风吹散母云后留下的断续亮边。
- `skyField.ts` 中的 `tide` 和 `association` 决定这两处结构的位置。`skyShaders.ts` 将视线投到各自的深度平面，让云气和星团共享视差。仅微弱的弥散尘埃固定在远处天球上。`SkySphere.tsx` 缓存当前视野，星盘自转时不重复渲染云层。
- `GalaxyDisk.tsx` 在首页和编辑器共用同一份 CPU 星表和 64³ 密度数据。每个 WebGL 上下文独立烘焙弥散星光。上下文恢复时重新烘焙。
- `diskShaders.ts` 用随半径变化的旋转和保体积的剪切使气体流动。沿视线取样 7 到 32 次，累积弥散星光、散射和消光。星点用三个样本估计前景消光。这里采用程序化流场，未求解流体动力学方程。编辑器和系统减弱动态效果模式下暂停气体流动。
- `resolution.ts` 控制首页 3D 画布的像素比。持续低于 32 FPS 时降低分辨率，持续高于 54 FPS 时逐步恢复，上限为 1.75 倍。界面文字和按钮不参与缩放。
- 调亮度时分别检查盘面、恒星与核球，再调整 `GalaxyCanvas.tsx` 的 Bloom。检查俯视、侧视、近景和星区边界。根目录 `export-galaxy.html` 是独立的旧版导出工具。

## 数据从哪来

设定数据分三层，改内容时先确认改哪层：

1. **数据库为准**（`backend/data/belka.db`）：星区几何与介绍、航区/航道、世界/行星/卫星/城市、国家、地理自然、物种、大书库 34 篇、画廊 12 幅、19 个角色。
2. **前端硬编码**（`frontend/src/data/`）：骑士团编制表、势力介绍、游猎骑士队与本部成员名单、星区常量兜底。改这些要改代码。
3. **灌库脚本**（`backend/scripts/`）：`seed_archive.py`（大书库）、`seed_regions.py`（星区几何 + 默认航区/国家）、`seed_geography.py`、`seed_gallery.py`。脚本按标题/URL 去重，可重复执行；也可以直接调 PUT 接口改库。

其他脚本：`inspect_db.py` 打印所有表结构与行数，`gen_db_docs.py` 重新生成 `doc/database.html`。

## API 一览

统一前缀 `/api`，响应体 `{ code, message, data }`；写操作直接 `PUT` 全量字段，不做乐观锁。

| 资源 | 端点 |
|---|---|
| 健康检查 | `GET /health` |
| 国家 | `GET /nations`、`GET /nations/:id`、`PUT /nations/:id`、`DELETE /nations/:id` |
| 星区 | `GET /regions`（`?nation=` 过滤）、`GET /regions/:id`、`PUT /regions/:id`、`DELETE /regions/:id` |
| 航区 | `GET /districts`（按星区分组）、`GET/PUT /regions/:id/districts`、`DELETE /regions/:id/districts/:name` |
| 航道 | `GET /routes`、`GET/PUT /regions/:id/routes`、`DELETE /regions/:id/routes/:name` |
| 世界 | `GET /worlds`（`?region=` 过滤）、`PUT /worlds`、`DELETE /worlds/:region/:owner/:name` |
| 地理自然 | `GET /geography`、`GET /geography/:id` |
| 物种 | `GET /species`（`?category=`）、`GET /species/:id`、`POST /species`、`PUT/DELETE /species/:id` |
| 大书库 | `GET /archive-docs`（`?keyword=`）、`GET /archive-docs/:id`、`POST /archive-docs`、`PUT/DELETE /archive-docs/:id`、`GET /archive-keywords` |
| 画廊 | `GET /gallery`（`?category=`）、`GET /gallery/:id`、`POST /gallery`、`PUT/DELETE /gallery/:id`、`GET /gallery-categories` |
| 角色 | `GET /characters`、`GET /characters/:id`、`PUT/DELETE /characters/:id` |

完整字段与外键见 [doc/database.html](doc/database.html)。

## 开发约定

- **改表结构**：只在 `backend/app/database.py` 的 `MIGRATIONS` 末尾追加一条新版本，启动时按 `schema_version` 自动执行，不要改动已发布的迁移。
- **改数据库文档**：跑 `python scripts/gen_db_docs.py`，别手改 `doc/database.html`。
- **改完前端**：跑 `npm run build`（含 `tsc -b` 严格类型检查，仓库没有单独的 lint 配置）。
- **拆组件惯例**：页面文件只留状态、副作用与布局；子组件、常量、页面级 CSS 放到同目录的子文件夹（参考 `pages/library/`、`pages/detail/`、`pages/regionEditor/panels/`）。超过约 300 行就该考虑拆。
- **画廊图片**：原图放 `public/gallery/`，缩略图放 `public/gallery/thumbs/`（同名、长边约 960），再由 `seed_gallery.py` 记录路径；网格用缩略图，大图查看器用原图。
- **角色/大书库正文**：角色整份 JSON 存 `character_profile.data`；大书库正文含 `# 标题` 行时前端按编制表卡片渲染，`##`/`###` 分级标题与 `-` 列表也可以直接写在正文里。

## 已知待办

- 数据：物种库 4 条全在「智慧物种」，侧栏的野生物种/敌对物种为空；骑士团 12 个里「云霄」未进侧栏；`docs/贝尔卡编年史.md` 末尾列了 7 条设定冲突待定稿。
- 首页「俯视」模式（`topDown`）当前没有单独按钮。地图编辑器自动保存仍逐条发起 PUT 请求。现有测试覆盖星表和气体密度场，尚无 CI。
