import './characterDetailView.css'
import { assetUrl } from '../assets/urls'
import { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import type { CharacterDetail } from '../data/characters'
import { Card, CardTitle, HoverCell } from '../components/DetailCards'
import CombatRadar from './detail/CombatRadar'

// ============================================================
// 立绘展示卡片
// ============================================================
function Lightbox({ src, onClose }: { src: string; onClose: () => void }) {
  return createPortal(
    <div
      onClick={onClose}
      className="character-detail-lightbox"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="character-detail-viewport"
      >
        <img
          src={src}
          alt="立绘"
          className="character-detail-image"
        />
      </div>
    </div>,
    document.body
  )
}

function PortraitCard({ portraits }: { portraits: CharacterDetail['portraits'] }) {
  const [idx, setIdx] = useState(0)
  const [lightbox, setLightbox] = useState(false)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // 自动切换
  useEffect(() => {
    if (portraits.length <= 1) return
    timerRef.current = setInterval(() => {
      setIdx((prev) => (prev + 1) % portraits.length)
    }, 4000)
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [portraits.length])

  // 手动切换时重置定时器
  const goTo = (i: number) => {
    setIdx(i)
    if (timerRef.current) clearInterval(timerRef.current)
    if (portraits.length > 1) {
      timerRef.current = setInterval(() => {
        setIdx((prev) => (prev + 1) % portraits.length)
      }, 4000)
    }
  }

  const current = portraits[idx]

  return (
    <Card>
      {!current ? (
        <div className="character-detail-empty">
          <span className="character-detail-empty-label">
            暂无立绘
          </span>
        </div>
      ) : (
      <>
      <div className="character-detail-portrait" data-multiple={portraits.length > 1}>
        <img
          key={idx}
          src={assetUrl(current.src)}
          alt={current.label ?? '立绘'}
          onClick={() => setLightbox(true)}
          className="character-detail-slide"
        />
        {/* 底部蒙版 */}
        <div className="character-detail-mask" />
        {/* 左右翻页按钮 */}
        {portraits.length > 1 && (
          <>
            <button
              onClick={(e) => { e.stopPropagation(); goTo((idx - 1 + portraits.length) % portraits.length) }}
              className="character-detail-prev"
            >
              ◂
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); goTo((idx + 1) % portraits.length) }}
              className="character-detail-next"
            >
              ▸
            </button>
          </>
        )}
      </div>
      {portraits.length > 1 && (
        <div className="character-detail-pagination">
          {portraits.map((p, i) => (
            <button
              key={i}
              onClick={() => goTo(i)}
              title={p.label}
              className="character-detail-dot" data-current={i === idx}
            />
          ))}
        </div>
      )}
      {lightbox && <Lightbox src={assetUrl(current.src)} onClose={() => setLightbox(false)} />}
      </>
      )}
    </Card>
  )
}

// ============================================================
// 基本信息卡片（标题 + 属性网格 + 认证网格）
// ============================================================
function BasicInfoCard({ data }: { data: CharacterDetail }) {
  const { basic } = data
  return (
    <Card>
      {/* 名字 */}
      <h2 className="character-detail-name">
        {basic.name}
      </h2>
      {/* 头衔 */}
      <div className="character-detail-titles">
        {basic.titles.map((t) => (
          <span key={t} className="character-detail-title">
            {t}
          </span>
        ))}
      </div>

      {/* 属性网格 */}
      <div className="character-facts">
        {basic.attrs.map((a) => (
          <HoverCell key={a.label}>
            <div className="character-detail-attr-key">
              {a.label}
            </div>
            <div className="character-detail-attr-value">
              {a.value}
            </div>
          </HoverCell>
        ))}
      </div>

      {/* 认证 */}
      <div className="character-detail-certs">
        {basic.certs.map((c) => (
          <HoverCell key={c.label} compact>
            <span className="character-detail-cert-key">{c.label} </span>
            <span className="character-detail-cert-value">{c.value}</span>
          </HoverCell>
        ))}
      </div>
    </Card>
  )
}

// ============================================================
// 通用正文卡片（简介、战斗风格等）
// ============================================================
function SectionCard({ title, body, items, entries }: CharacterDetail['sections'][number]) {
  return (
    <Card>
      <CardTitle>{title}</CardTitle>
      {items ? (
        <div className="character-detail-list">
          {items.map((item, i) => (
            <div key={i} className="character-detail-item">
              {item}
            </div>
          ))}
        </div>
      ) : body && (
        <div className="character-detail-body">
          {body}
        </div>
      )}
      {entries?.map(entry => (
        <section className="character-entry" key={entry.title}>
          <h4>{entry.title}</h4>
          <p>{entry.body}</p>
        </section>
      ))}
    </Card>
  )
}

// ============================================================
// 魔装卡片
// ============================================================
function EquipmentCard({ data }: { data: CharacterDetail }) {
  const eq = data.equipment[0]
  if (!eq) return null

  return (
    <Card>
      <CardTitle>{eq.title}</CardTitle>
      {eq.subtitle && (
        <div className="character-detail-subtitle">
          {eq.subtitle}
        </div>
      )}
      {eq.intro && (
        <div className="character-detail-intro">
          {eq.intro}
        </div>
      )}
      {eq.items.map((item) => (
        <div key={item.name} className="character-detail-equipment">
          <div className="character-detail-equipment-heading">
            <span className="character-detail-equipment-name">
              {item.name}
            </span>
            {item.code && (
              <span className="character-detail-code">
                {item.code}
              </span>
            )}
          </div>
          <div className="character-detail-description">
            {item.desc}
          </div>
        </div>
      ))}
    </Card>
  )
}

// ============================================================
// 生平时间轴卡片
// ============================================================
function TimelineCard({ events }: { events: CharacterDetail['timeline'] }) {
  return (
    <Card>
      <CardTitle>角色生平</CardTitle>
      <div className="character-detail-timeline">
        {events.map((ev, i) => (
          <div key={i} className="character-detail-event" data-has-next={i < events.length - 1}>
            {/* 时间轴圆点 */}
            <div className="character-detail-marker" />
            <div className="character-detail-year">
              王庭历{ev.year}年 · {ev.age}岁
            </div>
            <div className="character-detail-event-text">
              {ev.event}
            </div>
          </div>
        ))}
      </div>
    </Card>
  )
}

// ============================================================
// 台词卡片
// ============================================================
function QuotesCard({ quotes }: { quotes: CharacterDetail['quotes'] }) {
  return (
    <Card>
      <CardTitle>台词</CardTitle>
      <div className="character-detail-quotes">
        {quotes.map((q, i) => (
          <div key={i} className="character-detail-quote">
            <div className="character-detail-quote-text">
              {q.text}
            </div>
            {q.context && (
              <div className="character-detail-context">
                {q.context}
              </div>
            )}
          </div>
        ))}
      </div>
    </Card>
  )
}

// ============================================================
// 主视图
// ============================================================
export default function CharacterDetailView({ data }: { data: CharacterDetail }) {
  return (
    <div className="character-detail-column">
      <div className="character-overview">
        <PortraitCard portraits={data.portraits} />
        {data.combatRatings && <Card><CombatRadar ratings={data.combatRatings} /></Card>}
      </div>

      {/* 基本信息 */}
      <BasicInfoCard data={data} />

      {/* 通用分区（简介、战斗风格） */}
      {data.sections.map((s) => (
        <SectionCard key={s.id} {...s} />
      ))}

      {/* 魔装 */}
      <EquipmentCard data={data} />

      {/* 附录（血魔法等专题文章，放在魔装之后） */}
      {data.appendix?.map((s) => (
        <SectionCard key={s.id} {...s} />
      ))}

      {/* 生平时间轴 */}
      {data.timeline.length > 0 && <TimelineCard events={data.timeline} />}

      {/* 台词 */}
      {data.quotes.length > 0 && <QuotesCard quotes={data.quotes} />}
    </div>
  )
}
