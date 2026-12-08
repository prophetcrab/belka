import { CYAN, LINE, MONO, SERIF } from './theme'

/** 大书库页面的局部样式（含 3D 悬板、卡片网格、数据卡片排版） */
export const LIBRARY_CSS = `
        @keyframes libFade { from { opacity: 0; transform: translateY(7px); } to { opacity: 1; transform: none; } }
        @keyframes libBarIn { from { opacity: 0; } to { opacity: 1; } }
        .lib-dim { transition: color 0.22s ease; }
        .lib-dim:hover { color: rgba(${LINE},0.95) !important; }
        .lib-kw { transition: color 0.22s ease; }
        .lib-kw:hover { color: rgba(${CYAN},0.95) !important; }
        /* 图标视图：图标横向排列、自动换行；尺寸随视口缩放，避免 2K 下过小 */
        .lib-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(clamp(158px, 9.5vw, 232px), 1fr));
          gap: clamp(6px, 0.5vw, 12px);
          /* 从左上角开始排列 */
          align-content: start;
        }
        .lib-tile {
          position: relative; display: flex; flex-direction: column; align-items: center;
          gap: clamp(9px, 0.7vw, 13px);
          padding: clamp(16px, 1.3vw, 26px) 10px clamp(13px, 1.1vw, 20px);
          cursor: default; border-radius: 4px;
          border: 1px solid transparent;
          transition: background 0.16s ease, border-color 0.16s ease;
        }
        .lib-tile:hover { background: rgba(${LINE},0.05); border-color: rgba(${LINE},0.14); }
        .lib-tile.sel { background: rgba(${CYAN},0.09); border-color: rgba(${CYAN},0.4); }
        .lib-title {
          font-family: ${SERIF}; font-size: clamp(12.5px, 0.92vw, 16px); letter-spacing: 0.03em; line-height: 1.4;
          text-align: center; width: 100%;
          display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;
          overflow: hidden; word-break: break-word;
        }
        .lib-tile svg { width: clamp(30px, 2.1vw, 42px); height: auto; }
        /* 左板关键字行 */
        .lib-kwrow { display: flex; align-items: baseline; justify-content: space-between; padding: clamp(7px, 0.6vh, 10px) 0; cursor: pointer; border-bottom: 1px solid rgba(${LINE},0.08); }
        .lib-kwrow-name { font-size: clamp(12.5px, 0.9vw, 15.5px); letter-spacing: 0.06em; }
        .lib-kwrow-count { font-family: ${MONO}; font-size: clamp(9.5px, 0.68vw, 12px); }
        /* 卡片式数据版面（编制表 / 规格表） */
        .data-section + .data-section { margin-top: clamp(22px, 2.2vw, 34px); }
        .data-section-head {
          display: flex; align-items: center; gap: 12px;
          font-family: ${MONO}; font-size: clamp(10.5px, 0.76vw, 13px);
          letter-spacing: 0.24em; color: rgba(${CYAN},0.8);
          margin-bottom: clamp(10px, 1vw, 16px);
        }
        .data-section-head::after {
          content: ''; flex: 1; height: 1px;
          background: linear-gradient(90deg, rgba(${CYAN},0.35), rgba(${LINE},0.04));
        }
        .data-grid {
          display: grid; gap: clamp(10px, 1vw, 16px);
          grid-template-columns: repeat(auto-fill, minmax(clamp(260px, 22vw, 340px), 1fr));
          align-items: start;
        }
        .data-card {
          border: 1px solid rgba(${LINE},0.14); border-radius: 10px;
          background: linear-gradient(158deg, rgba(${LINE},0.045), rgba(${LINE},0.015));
          overflow: hidden;
        }
        /* 三级指挥机关：更宽的三列，带青色强调线 */
        .data-grid--command { grid-template-columns: repeat(auto-fit, minmax(clamp(340px, 30vw, 460px), 1fr)); }
        .data-card--wide {
          border-color: rgba(${CYAN},0.3);
          box-shadow: 0 0 30px -18px rgba(${CYAN},0.5);
        }
        .data-card--wide .data-card-head { background: rgba(${CYAN},0.09); }
        .data-card-head {
          display: flex; align-items: baseline; justify-content: space-between; gap: 10px;
          padding: 11px 15px; border-bottom: 1px solid rgba(${LINE},0.12);
          background: rgba(${CYAN},0.05);
        }
        .data-card-title {
          font-family: ${SERIF}; font-size: clamp(14px, 0.98vw, 16.5px); font-weight: 600;
          letter-spacing: 0.06em; color: #eef6fc;
        }
        .data-card-badge {
          flex-shrink: 0; font-family: ${MONO}; font-size: clamp(10px, 0.72vw, 12.5px);
          letter-spacing: 0.04em; color: rgba(${CYAN},0.95);
          border: 1px solid rgba(${CYAN},0.3); border-radius: 999px; padding: 2px 9px;
          white-space: nowrap;
        }
        .data-card-body { padding: 8px 15px 12px; }
        .data-row {
          display: flex; gap: 14px; align-items: baseline;
          padding: 5px 0; border-bottom: 1px dashed rgba(${LINE},0.06);
        }
        .data-row:last-child { border-bottom: none; }
        .data-k {
          flex: 0 0 auto; width: 10em; box-sizing: border-box;
          font-family: ${SERIF}; font-size: clamp(12px, 0.84vw, 14px);
          letter-spacing: 0.02em; color: rgba(${LINE},0.52);
        }
        .data-v {
          flex: 1; min-width: 0; word-break: break-word;
          font-family: ${MONO}; font-size: clamp(11.5px, 0.8vw, 13px);
          letter-spacing: 0.01em; color: rgba(${LINE},0.9);
        }
        .data-full {
          padding: 5px 0; border-bottom: 1px dashed rgba(${LINE},0.06);
          font-family: ${SERIF}; font-size: clamp(12px, 0.84vw, 14px); line-height: 1.85;
          letter-spacing: 0.02em; color: rgba(${LINE},0.72);
        }
        .data-full:last-child { border-bottom: none; }
        /* 行的负边距会让内容略宽于容器，禁止横向滚动以免出现横向滚动条 */
        .lib-feed { overflow-x: hidden; }
        .lib-feed::-webkit-scrollbar { width: 6px; }
        .lib-feed::-webkit-scrollbar-thumb { background: rgba(${CYAN},0.22); border-radius: 3px; }
        .lib-feed::-webkit-scrollbar-track { background: transparent; }
        @media (max-width: 980px) {
          .lib-persp { overflow-y: auto; align-items: flex-start !important; }
          .lib-stage { flex-direction: column !important; gap: 18px !important; height: auto !important; max-height: none !important; }
          .lib-stage > div { width: 100% !important; }
          .lib-feed { overflow-y: visible !important; }
        }
        @media (prefers-reduced-motion: reduce) { .lib-fade, .lib-bar { animation: none !important; } }
`
