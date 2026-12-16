# Belka —— 个人 OC 世界观展示站

前后端分离的个人世界观站点：首页是一张可旋转的 3D 银河，八个星区直接画在星盘上，点击查看设定；侧栏进入骑士团、物种库、大书库、画廊，另有一个把星区/航区/航道/世界画到星图上的地图编辑器。

| 层面 | 技术 |
|------|------|
| 后端 | Flask 3 + Python 原生 `sqlite3`（无 ORM） |
| 前端 | React 19 + Vite 7 + TypeScript（strict） |
| 3D | Three.js + @react-three/fiber + @react-three/drei + @react-three/postprocessing |
| 样式 | Tailwind CSS 4、按功能组织的 CSS、独立的 3D 配色和着色器 |

## 分层和修改入口

| 要改的内容 | 修改位置 | 约定 |
|---|---|---|
| 页面外观 | 组件旁的 `*.css`、`frontend/src/styles/` | 布局、悬停和动画用 CSS，组件用 `data-*` 或 `aria-*` 表示状态。运行时坐标、颜色、缩放可留在渲染层 |
| 交互和绘制 | `pages/`、`galaxy/`、`hooks/` | 页面组装视图，Hook 管理选择和请求生命周期。纯计算放在独立的 `.ts` 模块 |
| 前端接口 | `frontend/src/api/`、`types/` | 按领域调用函数。`client.ts` 统一处理请求、JSON、错误和取消，组件不拼接接口地址 |
| 后端 | `backend/app/` | `routes` 处理 HTTP，`services/geo.py` 管理空间航区约束和世界字段兼容，`models` 封装 SQL。简单查询可直接调用模型 |
| 内容数据 | `backend/data/`、`shared/map/`、`frontend/src/data/` | 在线内容以 SQLite 为准。导入用的 JSON、共用地图定义、仅前端使用的名单分别维护 |
| 图片和纹理 | `frontend/public/`、`frontend/src/assets/` | 原图按原路径存放，头像映射和 URL 解析集中在 `assets/urls.ts`。随包发布的徽章由 Vite 处理 |

以地图编辑器为例，`RegionEditorPage.tsx` 负责布局，`useRegionEditor.ts` 管理图层和选择，`useVertexEditor.ts` 处理顶点编辑，`useEditorData.ts` 维护可编辑副本和自动保存，`editorData.ts` 负责字段转换及差异比较，最后由 `api/map.ts` 调用后端。初次读取不会写库。地图绘制停止 600 毫秒后只提交变化的记录，失败可重试。航区资料与几何分别提交。世界资料在点击「保存世界」时提交，移动世界只更新坐标。

## 目录结构

```
Belka/
├── shared/map/                  # 星区名称与离线介绍、边界路径、各星区航区数
├── backend/
│   ├── app/
│   │   ├── __init__.py          # 应用工厂：CORS、中文 JSON、注册蓝图、/api/health
│   │   ├── config.py            # 配置（数据库路径）
│   │   ├── database.py          # 连接、事务及迁移执行
│   │   ├── migrations.py        # 已发布的增量迁移 MIGRATIONS（v1→v31）
│   │   ├── services/geo.py      # 星图写入规则和兼容处理
│   │   ├── models/              # 原生 SQL 封装：星区/航区/航道/世界/国家/物种/大书库/画廊/角色/地理
│   │   ├── routes/              # Blueprint，统一挂在 /api
│   │   └── utils/response.py    # 统一响应 {code, message, data}
│   ├── data/belka.db            # SQLite（WAL，已迁移到 v31，含全部内容）
│   ├── data/seeds/              # 大书库、地理、画廊、星区的初始内容
│   ├── scripts/                 # 灌库与工具脚本（见下）
│   └── run.py                   # 启动入口，:5000
├── doc/database.html            # 数据库结构 + API 文档（由脚本生成，勿手改）
├── docs/贝尔卡编年史.md          # 从 34 篇大书库文章整理的年表与待校正清单
├── docs/贝尔卡星系设计稿.md      # 王庭十三行星、卫星、轨道设施和小行星带
└── frontend/
    ├── public/                  # 角色立绘、画廊原图 + thumbs 缩略图、银河全景图
    └── src/
        ├── App.tsx              # 首页、地图编辑器和旧链接路由
        ├── api/                 # client、archive、content 和 map
        ├── hooks/               # useResource 负责读取数据，useElementSize 监听布局尺寸
        ├── assets/              # 资源路径解析、头像索引、随包发布的徽章
        ├── styles/              # 3D 星区及世界预览配色
        ├── galaxy/              # 首页 3D 银河
        │   ├── GalaxyCanvas.tsx          # 画布、页面状态、图层开关
        │   ├── CameraController.tsx      # OrbitControls、构图偏移与俯视过渡
        │   ├── mapLayers.ts             # 图层开关和按星区筛选
        │   ├── useRegions.ts            # 在线数据和离线地图、配色合并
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
        │   ├── wangting/                 # 八个星区的三维分割、合批几何和王庭独立预览
        │   └── utils.ts                  # 共享纹理工具
        ├── sidebar/             # 左侧 3D 玻璃侧栏（模块入口 + 子菜单）
        ├── pages/
        │   ├── HomePage.tsx              # 首页星盘、侧栏及右侧面板切换
        │   ├── GovernmentPanel.tsx       # 政务院栏目入口
        │   ├── administration/           # 帝国概览与行政区划
        │   │   ├── EmpireTerritory.tsx / GalaxyProfile.tsx  # 疆域概览和母星系档案
        │   │   ├── AdministrativeMap.tsx / DistrictView.tsx  # 平面地图和航区立体图
        │   │   ├── WorldMarker.tsx / SystemMap.tsx          # 重点世界与星系图
        │   │   ├── systemChart.ts / useSystemChart.ts       # 正交投影、标注避让和公转时钟
        │   │   ├── SystemBodies.tsx                        # 星系模型和镜头
        │   │   ├── useChart.ts / useDistrictOrbit.ts        # 平面图交互和立体镜头控制
        │   │   ├── useDistrictPlan.ts / planWorker.ts       # 读取航区资料和调度分区计算
        │   │   ├── districtPlan.ts / districtSpace.ts       # 平面分区和立体边界
        │   │   ├── districtCamera.ts / DistrictBackdrop.tsx # 镜头投影和星空绘制
        │   │   └── DistrictSearch.tsx / searchDistricts.ts  # 航区名称、编号和搜索
        │   ├── library/                  # 大书库
        │   │   ├── LibraryPanel.tsx      # 关键字索引、文章列表和旧文章链接
        │   │   ├── ReaderView.tsx        # 阅读视图（正文/标题层级/列表）
        │   │   ├── CardBlocks.tsx        # 「# 标题」正文 → 编制表卡片
        │   │   └── library.css           # 书库与阅读样式
        │   ├── GalleryPanel.tsx          # 画廊缩略图和大图查看器
        │   ├── DetailPanel.tsx           # 骑士团/势力详情面板（外壳 + 地理分支）
        │   ├── detail/                   # 详情面板的零件
        │   │   ├── DetailFrame.tsx       # 骑士团、大书库和画廊共用的右侧面板
        │   │   ├── MemberCard.tsx        # 成员头像卡与空位
        │   │   ├── RightPanelContent.tsx # 左侧选项 → 右侧内容分发
        │   │   ├── CharacterDetailPanel.tsx
        │   │   └── menuConfig.ts         # 各骑士团/势力的菜单结构
        │   ├── SpeciesPanel.tsx          # 物种库面板
        │   ├── CharacterDetailView.tsx   # 角色详情卡片
        │   ├── GeographyDetailView.tsx   # 地理自然条目
        │   └── regionEditor/             # 地图编辑器
        │       ├── RegionEditorPage.tsx  # 编辑器入口与布局
        │       ├── useRegionEditor.ts / useVertexEditor.ts  # 图层、选择、顶点编辑与撤销
        │       ├── editorData.ts / useEditorData.ts  # 数据转换、加载与自动保存
        │       ├── useDistrictInfo.ts    # 航区资料草稿与保存
        │       ├── EditorDialog.tsx      # 共用弹窗，样式见 dialog.css
        │       ├── constants.ts          # 工具、图层、场景参数
        │       ├── EditorScene.tsx / EditorCamera.tsx / EditorSurface.tsx  # 场景、相机与交互
        │       ├── DistrictWorkspace.tsx / positionInDistrict.ts  # 立体航区与世界定位
        │       ├── WorldEditorPopup.tsx / useWorldDraft.ts / WorldInfoPanel.tsx
        │       ├── system/               # 天体编辑、轨道布局、2D 与 3D 预览
        │       └── panels/               # 侧栏、顶点检查器和航区资料
        ├── data/                # 前端硬编码数据（骑士团编制、势力、游骑兵名单、星区兜底）
        ├── components/          # 王庭历时钟、玻璃面板渲染、通用卡片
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
npm run models:royal   # 重新生成贝尔卡主星、轨道建筑群与森特姆斯的 GLB
npm test               # 所有前端测试，含分层、资源、请求与地图编辑回归
npm run test:galaxy    # 星表和三维密度场回归测试，需支持 --experimental-strip-types 的 Node.js（已验证 v24）
```

后端回归测试在 `backend` 下运行 `..\.venv\Scripts\python.exe -m unittest discover -s tests`，使用内存或临时 SQLite 文件。前端的 `npm test` 需支持 TypeScript 类型擦除的 Node.js，已验证 v24。

世界编辑器可在空白行星上套用王庭世界。主星与轨道建筑群分别存为一颗行星和一颗同心卫星。打开组合预览可切换示意比例和设定比例，后者包含地表建筑高度。轨道建筑群单独预览支持内外星环与永恒之心的特写。模型位于 `frontend/src/assets/models/`，共用地心和 Y 极轴，每单位 1,000 公里，查看器需支持 `EXT_mesh_gpu_instancing`。

恒星系、行星、卫星和城市共用势力归属树。可直接选择任意层级，或点势力旁的加号创建下级。点击「保存世界」后，其他世界也可选用该路径。归属树由地图国家、已保存的归属和当前草稿汇总，沿用 `affiliation` 文本字段，以 `-` 分隔层级。清除归属只影响当前对象。

森特姆斯使用「要塞世界」模型。打开 3D 单体模型，点击「城市名称」可查看当前半球的城名与人口。模型中的十二座城垣按城市列表顺序匹配，前十座分列南北两条纬圈，最后两座位于两极。城市简介可在「资料总览」中展开查看。

### 可选配置

| 环境变量 | 缺省值 | 作用 |
|---|---|---|
| `BELKA_DATABASE` | `backend/data/belka.db` | Flask、迁移、灌库和维护脚本使用相同的数据库。相对路径从 `backend/` 解析 |
| `VITE_API_BASE_URL` | `/api` | 前端业务接口前缀。独立部署可设为包含 `/api` 的完整地址 |
| `VITE_ASSET_BASE_URL` | Vite 的 `BASE_URL` | `public` 图片的根地址。已有完整 URL 不作改写 |

前端变量在启动 Vite 或打包前设置。运行前端开发服务和构建时须保留同级的 `shared/map/`，构建产物已包含默认地图数据。后端运行时只需应用代码与数据库，只有地图灌库和对应测试需要共享 JSON。

## 模块与入口

| 模块 | 入口 | 说明 |
|---|---|---|
| 银河首页 | `/` | 3D 星盘、星区详情、五个地图图层及航区和航道的独立筛选 |
| 政务院 | 首页侧栏 | 「行政区划」可从星区地图进入航区地图，按编号或名称定位航区。进入立体图后双击重点世界可查看星系图，按 Esc 返回航区 |
| 大书库 | 首页侧栏 | 检索标题、关键词、档号、正文和摘要。用空格分隔的多个词需全部命中同一份档案，可点击标签进一步筛选。旧链接 `/library` 和 `/library?doc=史·023` 仍可打开对应内容 |
| 画廊 | 首页侧栏 | 在右侧面板浏览缩略图和大图，支持缩放、旋转、翻转、拖拽和键盘操作。旧链接 `/gallery` 仍可打开面板 |
| 地图绘制 | `/mapdraw` | 国家/星区/航区/航道绘制与自动保存、立体航区内的世界定位、恒星系编辑与预览 |
| 骑士团 / 物种库 | 覆盖层 | 由首页侧栏打开，不走路由 |

首页右上角是「王庭历」时钟：1 年 = 7 月 × 60 天 = 420 天，锚点 18035 年 1 月 1 日 ⇔ 2026-10-04。

## 银河视图与调参

拖动旋转，滚轮缩放。在「地图图层」中关闭星区可单独观察星盘。世界默认跟随航区或航道，手动切换后独立控制。两个筛选页签分别保存选择。

八个星区的默认边界由 [regionBorders.json](shared/map/regionBorders.json) 定义。相邻星区共用同一段路径，负号表示反向引用。灌库脚本和离线地图读取这份数据，在线地图以数据库中的顶点为准。修改默认边界后，在 `frontend` 下运行 `node --experimental-strip-types --test tests/regionBorders.test.mjs` 检查交叉和空洞。

政务院的航区图将三维航区生成点投影到 XZ 平面，按最近点划分二维边界，再沿星区轮廓裁剪。这样所有高度的航区都可以在同一张图上选取，编号和名称通过 `cell_index` 对应三维星图。平面图仅供查阅，不改动星图数据。

政务院 → 帝国概览中的「母星系 M34」链接通往 `/government/m34`。天文档案读取地理条目 `g_galaxy`，星图使用首页星表。图中面积占比取八星区正投影面积之和与直径 50 万光年的参考圆面积之比。星盘样本只计弥散星盘和旋臂，全部恒星样本还包括核球、星晕、星协和信标等光源。两组均按投影落点计数，排除星云和遗迹。亮星经过视觉加权，不能据此推算实际恒星数。

航区立体图复用首页的星盘和天球。`districtCamera.ts` 统一计算虚线边界与星空的镜头参数，`DistrictBackdrop.tsx` 在镜头变化时重绘背景。区内视点位于边界内侧，默认朝银心略偏向旋臂。左键拖动旋转，滚轮缩放，放大后可用右键或按住 Shift 拖动平移。

政务院和地图编辑器共用星系图。以王庭星区的 184 号航区为例，双击「贝尔卡星系」可查看恒星、行星和两条小行星带。点选行星后可进入卫星系统，查看卫星和轨道设施。星系图默认播放公转与自转，开启系统的减少动态效果选项时默认暂停。底栏可随时暂停或继续，返回立体地图后保留航区视角。天体资料仍从编辑器左侧列表打开。详见[贝尔卡星系设计稿](docs/贝尔卡星系设计稿.md)。

开启「航区」后可按星区筛选三维 Voronoi 空间块。八个星区共 2,037 块，其中王庭 357、磐石 247、引航 544、漩涡 102、边境 155、云霄 302、安东 206、哨卫 124。首页按需在 Web Worker 中生成航区表面。默认留出 5% 的间距，保留每个航区的内壁，原始体积和归属不变。进入 `/mapdraw` 选择「航区」和目标星区，可按名称或编号查找、点选空间块、右键旋转、查看中面剖切和编辑资料。

v29 将王庭航区改为三维分块，v30 新增其余七个星区。每个星区用自己的航区数作固定种子，以从零开始的 `district.cell_index` 绑定资料，界面从 001 开始编号。首页、编辑器和灌库脚本共用 [districtCounts.json](shared/map/districtCounts.json)。变更分块数量时需要同步迁移数据库。调整数量、外轮廓、顶点顺序或算法可能改变编号对应的位置，届时需复核已有世界的归属。王庭世界当前位于第 184 块。

选中立体航区后点击「进入航区」，可在航区内新建或移动世界。新坐标按星盘的 `[x, y, z]` 保存，兼容旧版 `[x, z]`。v31 增加恒星直径、行星和卫星的人工构造体类型，以及小行星带表。2D 和 3D 预览共用轨道布局，按直径压缩显示尺寸，并为小天体保留最小显示半径。轨道间距和公转速度仅用于示意。

调用 `PUT /worlds` 新建世界时传 `previous_name: null`，编辑时传原名，避免误覆盖同名记录。编辑资料时省略 `position` 可保留最新坐标，显式传 `null` 则取消放置。小行星带列表 `belts` 中的 `after` 表示带内侧的行星数量，`width` 和 `density` 均为 1–100 的整数。传空列表会清空带区，旧客户端省略该字段时保留已有带区。

- `starField.ts` 把设定中的 50 万光年盘径映射到编辑器的 18 个单位。大多数星点取自指数盘，另有 1.7 万颗年轻星按旋臂强度分布在两条主臂和两条短臂中。修改旋臂时要同时检查星表的 `armAngle` 和 `diffuseMap.ts` 中的相位。
- `OUTER_RADII` 按方位定义薄盘边缘，`OUTER_SHEAR` 控制外缘随半径的偏转。星点和弥散光共用这些参数。部分外盘星点组成短支臂，使用独立的随机序列，以便调整外缘时保留内盘与银心的星位。
- 薄盘、厚盘、核球和星晕的空间分布参考 [ESA 的银河结构图](https://www.esa.int/de/media/anatomy-of-the-milky-way)。`stellar.ts` 按星族抽取[恒星类型](https://science.nasa.gov/universe/stars/types/)。[发射云、反射云、行星状星云与超新星遗迹](https://science.nasa.gov/mission/hubble/science/universe-uncovered/hubble-nebulae/)分别由热星电离区、散射光、壳层和激波亮边表现。为了能在全景下辨认，星云尺寸、光度和抽样比例都做了视觉压缩。
- 首页的远景用两处局部结构表现不同阶段的恒星形成。左上方的伴星系取材于[设定中 M34 星晕的恒星流](backend/data/seeds/geography.json)，假想它曾近距离掠过 M34。老恒星向两侧散开，富含气体的一端点缀着[潮汐尾中诞生的年轻星团](https://science.nasa.gov/missions/hubble/nasas-hubble-traces-string-of-pearls-star-clusters-in-galaxy-collisions/)。下方的星协参考 [NGC 3324 的气体空腔](https://science.nasa.gov/missions/webb/nasas-webb-reveals-cosmic-cliffs-glittering-landscape-of-star-birth/)，表现恒星风吹散母云后留下的断续亮边。
- `skyField.ts` 中的 `tide` 和 `association` 决定这两处结构的位置。`skyShaders.ts` 将视线投到各自的深度平面，让云气和星团共享视差。仅微弱的弥散尘埃固定在远处天球上。`SkySphere.tsx` 缓存当前视野，星盘自转时不重复渲染云层。
- `GalaxyDisk.tsx` 在首页和编辑器共用同一份 CPU 星表和 64³ 密度数据。每个 WebGL 上下文独立烘焙弥散星光。上下文恢复时重新烘焙。
- `diskShaders.ts` 用随半径变化的旋转和保体积的剪切使气体流动。沿视线取样 7 到 32 次，累积弥散星光、散射和消光。星点用三个样本估计前景消光。这里采用程序化流场，未求解流体动力学方程。编辑器和系统减弱动态效果模式下暂停气体流动。
- `resolution.ts` 控制首页 3D 画布的像素比。持续低于 32 FPS 时降低分辨率，持续高于 54 FPS 时逐步恢复，上限为 1.75 倍。界面文字和按钮不参与缩放。
- 调亮度时分别检查盘面、恒星与核球，再调整 `GalaxyCanvas.tsx` 的 Bloom。检查俯视、侧视、近景和星区边界。根目录 `export-galaxy.html` 是独立的旧版导出工具。

## 数据从哪来

根据内容用途选择修改位置。

1. **数据库为准**（`backend/data/belka.db`）：星区几何与介绍、航区/航道、世界/行星/卫星/城市、国家、地理自然、物种、大书库 34 篇、画廊 12 幅、19 个角色。
2. **前端硬编码**（`frontend/src/data/`）：骑士团编制表、势力介绍、游猎骑士队与本部成员名单、星区常量兜底。改这些要改代码。
3. **共享地图**（`shared/map/`）包含 `regions.json`、`regionBorders.json`、`districtCounts.json`，由前端构建和后端灌库脚本分别读取。
4. **导入内容**放在 `backend/data/seeds/*.json`。**灌库脚本**（`backend/scripts/`）：`seed_archive.py`（大书库）、`seed_regions.py`（星区几何 + 默认航区/国家）、`seed_geography.py`、`seed_gallery.py`。大书库按标题、画廊按原图 URL 去重。重新灌库会更新已有内容，星区脚本也会覆盖默认星区的顶点。测试导入请用 `BELKA_DATABASE` 指定独立文件。

其他脚本：`inspect_db.py` 打印所有表结构与行数，`gen_db_docs.py` 重新生成 `doc/database.html`。

## API 一览

统一前缀 `/api`，响应体 `{ code, message, data }`。健康检查直接返回 `{"status":"ok"}`。星区和航区的 `PUT` 支持部分字段更新，世界保存会替换子表记录。

| 资源 | 端点 |
|---|---|
| 健康检查 | `GET /health` |
| 国家 | `GET /nations`、`GET /nations/:id`、`PUT /nations/:id`、`DELETE /nations/:id` |
| 星区 | `GET /regions`（`?nation=` 过滤）、`GET /regions/:id`、`PUT /regions/:id`、`DELETE /regions/:id` |
| 航区 | `GET /districts`（按星区分组，`?drawn=1` 仅返回手绘边界）、`GET/PUT /regions/:id/districts`、`DELETE /regions/:id/districts/:name`。改名时用 `previous_name` 指定原名称，同一事务内更新所属世界。三维航区只可修改名称和资料 |
| 航道 | `GET /routes`、`GET/PUT /regions/:id/routes`、`DELETE /regions/:id/routes/:name` |
| 世界 | `GET /worlds`（`?region=` 过滤）、`PUT /worlds`、`PUT /worlds/:region/:owner/:name/position`、`DELETE /worlds/:region/:owner/:name` |
| 地理自然 | `GET /geography`、`GET /geography/:id` |
| 物种 | `GET /species`（`?category=`）、`GET /species/:id`、`POST /species`、`PUT/DELETE /species/:id` |
| 大书库 | `GET /archive-docs`（`?keyword=`）、`GET /archive-docs/:id`、`POST /archive-docs`、`PUT/DELETE /archive-docs/:id`、`GET /archive-keywords` |
| 画廊 | `GET /gallery`（`?category=`）、`GET /gallery/:id`、`POST /gallery`、`PUT/DELETE /gallery/:id`、`GET /gallery-categories` |
| 角色 | `GET /characters`、`GET /characters/:id`、`PUT/DELETE /characters/:id` |

完整字段与外键见 [doc/database.html](doc/database.html)。

## 开发约定

- **改表结构**：只在 `backend/app/migrations.py` 的 `MIGRATIONS` 末尾追加一条新版本，启动时按 `schema_version` 自动执行，不要改动已发布的迁移。
- **改数据库文档**：跑 `python scripts/gen_db_docs.py`，别手改 `doc/database.html`。
- **改完前端**：跑 `npm run build`（含 `tsc -b` 严格类型检查，仓库没有单独的 lint 配置）。
- **拆组件惯例**：页面文件只留状态、副作用与布局；子组件、常量、页面级 CSS 放到同目录的子文件夹（参考 `pages/library/`、`pages/detail/`、`pages/regionEditor/panels/`）。超过约 300 行就该考虑拆。
- **画廊图片**：原图放 `public/gallery/`，缩略图放 `public/gallery/thumbs/`（同名、长边约 960），在 `backend/data/seeds/gallery.json` 记录路径，再运行 `seed_gallery.py`；网格用缩略图，大图查看器用原图。
- **角色/大书库正文**：角色整份 JSON 存 `character_profile.data`；大书库正文含 `# 标题` 行时前端按编制表卡片渲染，`##`/`###` 分级标题与 `-` 列表也可以直接写在正文里。

## 已知待办

- 数据：物种库 4 条全在「智慧物种」，侧栏的野生物种/敌对物种为空；骑士团 12 个里「云霄」未进侧栏；`docs/贝尔卡编年史.md` 末尾列了 7 条设定冲突待定稿。
- 首页「俯视」模式（`topDown`）当前没有单独按钮。地图编辑器按变更记录逐条保存，跨请求没有事务。自动化测试尚未接入 CI。
