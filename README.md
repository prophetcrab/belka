# Belka —— 个人 OC 世界观展示项目

前后端分离的个人世界观展示网站，支持角色、世界观设定、故事、画廊等模块。

## 技术栈

| 层面 | 技术 |
|------|------|
| 后端 | Flask + Python sqlite3 |
| 前端 | React 19 + Vite + TypeScript |
| 3D 渲染 | Three.js + react-three-fiber + @react-three/drei |
| 动画 | framer-motion |
| 样式 | Tailwind CSS 4 |

## 项目结构

```
Belka/
├── backend/                    # Flask 后端
│   ├── app/
│   │   ├── __init__.py         # 应用工厂
│   │   ├── config.py           # 配置
│   │   ├── database.py         # SQLite 连接与表初始化
│   │   ├── models/             # 数据模型（原生 SQL 封装）
│   │   ├── routes/             # API 路由（Blueprint）
│   │   └── utils/              # 工具（统一响应格式）
│   ├── data/belka.db           # SQLite 数据库文件（自动生成）
│   └── run.py                  # 启动入口
└── frontend/                   # React 前端
    ├── src/
    │   ├── components/         # 通用 UI 组件（Layout, Navbar, Loading）
    │   ├── pages/              # 页面（HomePage 带 3D 场景）
    │   ├── three/              # 3D 场景组件
    │   ├── hooks/              # 自定义 hooks（useApi）
    │   └── types/              # TypeScript 类型定义
    └── vite.config.ts          # Vite + API 代理配置
```

## 快速启动

### 后端

```bash
cd backend
pip install -r requirements.txt
python run.py
# → http://localhost:5000
# 健康检查: http://localhost:5000/api/health
```

### 前端

```bash
cd frontend
npm install
npm run dev
# → http://localhost:5173
```

## API 接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/health | 健康检查 |
| GET | /api/characters | 角色列表 |
| GET | /api/characters/:id | 角色详情 |
| GET | /api/characters/:id/relations | 角色关系 |
| GET | /api/world-settings | 世界观设定 |
| GET | /api/stories | 故事列表 |
| GET | /api/gallery | 画廊 |
