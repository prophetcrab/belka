import type { ArchiveDoc } from '../../library/archiveData'
import { CYAN, LINE, MONO, SERIF } from './theme'
import { CardBlocks, hasCards } from './CardBlocks'

/** 阅读页：占据右侧主面板的内容区（非浮层），顶部带返回 */
function ReaderView({ doc, onBack, onKeyword }: {
  doc: ArchiveDoc; onBack: () => void; onKeyword: (k: string) => void
}) {
  // 正文按空行切段渲染；含 "# " 标题时走卡片式渲染
  const paras = (doc.content || '').split(/\n{2,}/).map(s => s.trim()).filter(Boolean)
  const cards = hasCards(doc.content || '')

  return (
    <div
      className="lib-fade"
      style={{ height: '100%', display: 'flex', flexDirection: 'column', animation: 'libFade 0.35s ease both' }}
    >
      {/* 头栏：返回 + 编号 */}
      <div style={{
        flexShrink: 0, display: 'flex', alignItems: 'center', gap: 12,
        paddingBottom: 'clamp(12px, 1.2vh, 18px)', marginBottom: 'clamp(4px, 0.6vh, 10px)',
        borderBottom: `1px solid rgba(${LINE},0.14)`,
      }}>
        <button onClick={onBack} className="lib-dim" style={{
          background: 'none', border: 'none', cursor: 'pointer', fontFamily: MONO,
          fontSize: 'clamp(10.5px, 0.74vw, 13px)', letterSpacing: '0.22em', color: `rgba(${LINE},0.6)`, padding: 0,
        }}>◂ 返回文章列表</button>
        <span style={{ width: 1, height: 12, background: `rgba(${LINE},0.2)` }} />
        <span style={{ fontFamily: MONO, fontSize: 'clamp(10px, 0.7vw, 12.5px)', letterSpacing: '0.16em', color: `rgba(${LINE},0.4)` }}>{doc.code}</span>
        <span style={{ flex: 1 }} />
        <span style={{ fontFamily: MONO, fontSize: 'clamp(9.5px, 0.62vw, 11px)', letterSpacing: '0.18em', color: `rgba(${LINE},0.3)` }}>ESC 返回</span>
      </div>

      {/* 正文 */}
      <div className="lib-feed" style={{ flex: 1, overflowY: 'auto', paddingRight: 10 }}>
        <h2 style={{
          margin: 0, fontFamily: SERIF, fontSize: 'clamp(21px, 1.6vw, 29px)', fontWeight: 600,
          letterSpacing: '0.06em', lineHeight: 1.4, color: '#eef6fc',
        }}>{doc.title}</h2>

        {/* 关键字 */}
        {doc.keywords.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 14px', marginTop: 14, marginBottom: 6 }}>
            {doc.keywords.map(k => (
              <span key={k} className="lib-kw" onClick={() => onKeyword(k)}
                style={{ fontFamily: MONO, fontSize: 'clamp(10px, 0.7vw, 12.5px)', letterSpacing: '0.08em', cursor: 'pointer', color: `rgba(${CYAN},0.6)` }}>{k}</span>
            ))}
          </div>
        )}

        <div style={{ height: 1, margin: '16px 0 22px', background: `linear-gradient(90deg, rgba(${LINE},0.28), rgba(${LINE},0.04))` }} />

        {paras.length === 0 ? (
          <div style={{ fontFamily: MONO, fontSize: 12, letterSpacing: '0.16em', color: `rgba(${LINE},0.3)` }}>（本文暂无正文）</div>
        ) : cards ? (
          <CardBlocks content={doc.content} />
        ) : paras.map((p, i) => {
          // 散文正文：`##`/`###`/`####` 行渲染为小节标题（层级递减）
          const h = p.match(/^(#{1,4})\s+(.+)$/)
          if (h) {
            const lvl = h[1].length
            const size = lvl <= 2 ? 'clamp(17px, 1.22vw, 21px)' : lvl === 3 ? 'clamp(14.5px, 1.02vw, 17px)' : 'clamp(13px, 0.92vw, 15px)'
            const color = lvl <= 2 ? '#e6f1fa' : lvl === 3 ? `rgba(${CYAN},0.9)` : `rgba(${CYAN},0.72)`
            return (
              <div key={i} style={{
                margin: i === 0 ? 0 : (lvl <= 2 ? '2.1em 0 0.2em' : lvl === 3 ? '1.5em 0 0.1em' : '1.15em 0 0.05em'),
                fontFamily: SERIF,
                fontSize: size,
                fontWeight: 600, letterSpacing: '0.08em', lineHeight: 1.5,
                color,
                paddingLeft: lvl <= 2 ? 0 : (lvl === 3 ? 10 : 18),
                borderLeft: lvl <= 2 ? 'none' : `2px solid rgba(${CYAN},${lvl === 3 ? 0.35 : 0.2})`,
              }}>{h[2]}</div>
            )
          }
          // 纯列表块（每行以 - / · 开头）渲染为项目符号列表
          const lines = p.split('\n').map(s => s.trim()).filter(Boolean)
          if (lines.length > 0 && lines.every(l => /^[-·]\s/.test(l))) {
            return (
              <ul key={i} style={{ margin: '0.9em 0 0', paddingLeft: '1.15em', listStyleType: 'disc', display: 'flex', flexDirection: 'column', gap: 5 }}>
                {lines.map((l, j) => (
                  <li key={j} style={{
                    fontFamily: SERIF, fontSize: 'clamp(13px, 0.94vw, 15.5px)', lineHeight: 1.75,
                    letterSpacing: '0.02em', color: `rgba(${LINE},0.8)`, paddingLeft: 2,
                  }}>{l.replace(/^[-·]\s*/, '')}</li>
                ))}
              </ul>
            )
          }
          return (
            <p key={i} style={{
              margin: i === 0 ? 0 : '1.1em 0 0',
              fontFamily: SERIF, fontSize: 'clamp(13.5px, 0.98vw, 16.5px)', lineHeight: 2.05,
              letterSpacing: '0.03em', color: `rgba(${LINE},0.82)`, whiteSpace: 'pre-wrap',
            }}>{p}</p>
          )
        })}
      </div>
    </div>
  )
}

export default ReaderView
