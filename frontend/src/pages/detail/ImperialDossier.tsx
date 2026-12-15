import { assetUrl } from '../../assets/urls'
import { useId, useRef, useState } from 'react'
import type { CharacterDetail } from '../../data/characters'
import CombatRadar from './CombatRadar'
import PortraitViewport from './PortraitViewport'
import UnitBadge from './UnitBadge'
import './imperialDossier.css'

export function DossierMasthead({ unit }: { unit: string }) {
  return (
    <div className="dossier-masthead">
      <UnitBadge unit={unit} />
      <h3>贝尔卡帝国<span>骑士团人事档案</span></h3>
      <small>{unit}</small>
    </div>
  )
}

function DossierPortrait({ data, avatar }: { data: CharacterDetail; avatar?: string }) {
  const [index, setIndex] = useState(0)
  const viewer = useRef<HTMLDialogElement>(null)
  const [viewing, setViewing] = useState(false)
  const photos = avatar ? [{ src: avatar, label: '档案照' }, ...data.portraits] : data.portraits
  const photo = photos[index]
  if (!photo) return (
    <div className="dossier-portrait" aria-hidden="true">
      <span className="member-initial">{data.basic.name[0]}</span>
    </div>
  )

  const label = photo.label || `影像 ${index + 1}`
  const controls = photos.length > 1 && (
    <div className="dossier-switch">
      <button aria-label="上一张影像" onClick={() => setIndex((index + photos.length - 1) % photos.length)}>‹</button>
      <span aria-live="polite">{label}</span>
      <button aria-label="下一张影像" onClick={() => setIndex((index + 1) % photos.length)}>›</button>
    </div>
  )
  return (
    <div className="dossier-portrait">
      <button className="dossier-photo" aria-label={`放大查看${label}`} onClick={() => {
        viewer.current?.showModal()
        setViewing(true)
      }}>
        <img key={photo.src} src={assetUrl(photo.src)} alt={data.basic.name} data-headshot={photo.src === avatar || undefined} />
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d="M3 8V3H8M12 3H17V8M17 12V17H12M8 17H3V12" fill="none" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      </button>
      {controls}
      <dialog className="dossier-viewer" ref={viewer} aria-label={`${data.basic.name}的档案影像`}
        onClose={() => setViewing(false)}
        onKeyDown={event => event.stopPropagation()}
        onClick={event => { if (event.target === event.currentTarget) viewer.current?.close() }}>
        <button className="detail-close" aria-label="关闭影像" onClick={() => viewer.current?.close()}>✕</button>
        {viewing && <PortraitViewport key={photo.src} src={assetUrl(photo.src)} label={label} />}
        {controls}
      </dialog>
    </div>
  )
}

function MagicAssessment({ data }: { data: CharacterDetail }) {
  const combat = data.sections.find(section => section.id === 'combat')
  return (
    <>
      <div className="dossier-assessment">
        {data.combatRatings ? <CombatRadar ratings={data.combatRatings} /> : (
          <section className="combat-radar">
            <h3 className="combat-radar-heading">高阶魔法对抗</h3>
            <div className="detail-message">暂无评定</div>
          </section>
        )}
        <section className="dossier-certifications">
          <h3>职业认证</h3>
          <dl>
            {data.basic.certs.map(({ label, value }) => (
              <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
            ))}
          </dl>
        </section>
      </div>
      {combat && <section><h3>战术评议</h3><p>{combat.body}</p></section>}
    </>
  )
}

function Biography({ data }: { data: CharacterDetail }) {
  const bio = data.sections.find(section => section.id === 'bio')
  return (
    <>
      {bio && <div className="dossier-bio">
        {bio.body.split(/\n\s*\n/).map((paragraph, i) => (
          <p key={i}>{paragraph.replace(/"([^"\n]+)"/g, '“$1”')}</p>
        ))}
      </div>}
      {data.quotes.length > 0 && (
        <section>
          <h3>台词</h3>
          {data.quotes.map(({ text, context }) => (
            <blockquote key={text}>
              <p>{text}</p>
              {context && <footer>{context}</footer>}
            </blockquote>
          ))}
        </section>
      )}
    </>
  )
}

function Appointments({ data }: { data: CharacterDetail }) {
  return (
    <div className="dossier-appointments">
      {data.sections.filter(section => ['roles', 'nobility', 'rank'].includes(section.id)).map(section => (
        <section key={section.id} data-section={section.id}>
          <h3>{section.title}</h3>
          <ul>{section.items?.map(item => <li key={item}>{item}</li>)}</ul>
        </section>
      ))}
    </div>
  )
}

function EquipmentRegister({ data }: { data: CharacterDetail }) {
  return data.equipment.map(equipment => (
    <section key={equipment.id}>
      <h3>{equipment.subtitle || equipment.title}</h3>
      {equipment.intro && <p>{equipment.intro}</p>}
      {equipment.items.map(item => (
        <div className="dossier-item" key={item.name}>
          <h4>{item.code && <small>{item.code}</small>}{item.name}</h4>
          <p>{item.desc}</p>
        </div>
      ))}
    </section>
  ))
}

function CultivationRecord({ title, body }: { title: string; body: string }) {
  const [intro, ...chapters] = body.split(/^■[ \t]*/m)
  return (
    <section className="dossier-cultivation">
      <h3>{title}</h3>
      <p>{intro.trim()}</p>
      {chapters.map(chapter => {
        const [heading, ...lines] = chapter.trim().split(/\r?\n/)
        return (
          <details key={heading}>
            <summary>{heading}</summary>
            <p>{lines.join('\n')}</p>
          </details>
        )
      })}
    </section>
  )
}

const magicFields = new Set(['魔力属性', '魔导师等级', '魔力等级'])

export default function ImperialDossier({ data, avatar, unit }: { data: CharacterDetail; avatar?: string; unit: string }) {
  const id = useId()
  const [active, setActive] = useState(0)
  const { basic } = data
  const hasNobility = data.sections.some(section => section.id === 'nobility')
  const cultivation = data.sections.find(section => section.id === 'gongfa' && section.body.trim())
  const spells = data.appendix?.find(section => section.id === 'signature-magic')
  const supplements = [
    ...data.sections.filter(section => section.id === 'spirit'),
    ...(data.appendix ?? []).filter(section => section.id !== 'signature-magic'),
  ]
  const files = [
    { title: '魔导评定', content: <MagicAssessment data={data} /> },
    { title: '个人简介', content: <Biography data={data} /> },
    { title: hasNobility ? '军职与封爵' : '军职与军阶', content: <Appointments data={data} /> },
    { title: '魔装登记', content: <EquipmentRegister data={data} /> },
  ]
  if (cultivation) files.push({ title: '核心功法', content: <CultivationRecord {...cultivation} /> })
  if (supplements.length) {
    files.push({
      title: '附录',
      content: <>{supplements.map(section => (
        <section key={section.id}><h3>{section.title}</h3><p>{section.body}</p></section>
      ))}</>,
    })
  }
  if (spells?.entries?.length) {
    files.push({
      title: spells.title,
      content: (
        <>
          {spells.entries.map(entry => (
            <section key={entry.title}>
              <h3>{entry.title}</h3>
              <p>{entry.body}</p>
            </section>
          ))}
        </>
      ),
    })
  }
  return (
    <article className="dossier">
      <header className="dossier-cover">
        <DossierPortrait data={data} avatar={avatar} />
        <div className="dossier-identity">
          <UnitBadge unit={unit} />
          <h2>{basic.name}</h2>
          <p>{basic.titles.map(title => <span key={title}>{title}</span>)}</p>
        </div>
        <dl className="dossier-facts">
          {basic.attrs.map(({ label, value }) => {
            const [main, year] = value.split(/(?=（王庭历\d+年）$)/)
            return (
              <div key={label} data-magic={magicFields.has(label) || undefined}>
                <dt>{label}</dt>
                <dd>{main}{year && <small>{year}</small>}</dd>
              </div>
            )
          })}
        </dl>
      </header>
      <div className="dossier-tabs" role="tablist" aria-label="档案分卷">
        {files.map(({ title }, i) => (
          <button key={title} role="tab" id={`${id}-tab-${i}`} aria-selected={i === active}
            aria-controls={`${id}-file`} tabIndex={i === active ? 0 : -1} onClick={() => setActive(i)}
            onKeyDown={event => {
              const next = { ArrowLeft: (i + files.length - 1) % files.length, ArrowRight: (i + 1) % files.length,
                Home: 0, End: files.length - 1 }[event.key]
              if (next === undefined) return
              event.preventDefault()
              document.getElementById(`${id}-tab-${next}`)?.focus()
              setActive(next)
            }}>
            {title}
          </button>
        ))}
      </div>
      <div key={active} id={`${id}-file`} role="tabpanel" tabIndex={0}
        aria-labelledby={`${id}-tab-${active}`} className="dossier-file">
        {files[active].content}
      </div>
    </article>
  )
}
