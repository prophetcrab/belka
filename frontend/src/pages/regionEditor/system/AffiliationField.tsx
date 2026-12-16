import { createContext, useContext, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import type { World } from '../../../types/map'
import { Icon, IconButton } from '../EditorIcon'
import {
  affiliationLabel, affiliationParts, affiliationTree, type Affiliation, type AffiliationSource,
} from '../affiliations'
import './affiliationField.css'

const TreeContext = createContext<Affiliation[]>([])

export function AffiliationProvider({ source, draft, children }: {
  source: AffiliationSource; draft: World; children: ReactNode
}) {
  const { nations, worlds } = source
  const roots = useMemo(() => affiliationTree({ nations, worlds }, draft), [nations, worlds, draft])
  return <TreeContext.Provider value={roots}>{children}</TreeContext.Provider>
}

type FieldProps = { value: string; change: (path: string) => void }

function Branch({ node, value, change, add }: FieldProps & { node: Affiliation; add: (path: string) => void }) {
  const { name, path, children } = node
  const [expanded, setExpanded] = useState(true)
  const active = value === path
  return <li>
    <div className="af-row" data-active={active}>
      {children.length
        ? <IconButton title={(expanded ? '收起' : '展开') + name} icon="right" aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)} />
        : <i className="af-point" />}
      <button type="button" className="af-name" aria-pressed={active} title={affiliationLabel(path)}
        onClick={() => change(path)}>{name}{active && <Icon name="check" />}</button>
      <IconButton title={'在' + name + '下新增势力'} icon="plus" onClick={() => add(path)} />
    </div>
    {expanded && !!children.length && <ul>{children.map(child =>
      <Branch key={child.path} node={child} value={value} change={change} add={add} />)}</ul>}
  </li>
}

export default function AffiliationField({ value, change }: FieldProps) {
  const roots = useContext(TreeContext)
  const id = useId()
  const trigger = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [parent, setParent] = useState<string | null>(null)
  const [name, setName] = useState('')
  const parts = affiliationParts(value)
  const path = parts.join('-')
  const valid = name.split('-').every(part => part.trim())

  function close() {
    setOpen(false)
    setParent(null)
    trigger.current?.focus()
  }

  function choose(next: string) {
    if (next !== path) change(next)
    close()
  }

  function add(under: string) {
    setParent(under)
    setName('')
  }

  return <div className="af-field" onKeyDown={e => {
    if (!open || e.key !== 'Escape' || e.nativeEvent.isComposing) return
    e.preventDefault()
    e.stopPropagation()
    if (parent === null) close()
    else setParent(null)
  }}>
    <div className="af-heading">
      <span>势力归属</span>
      {path && <button type="button" onClick={() => choose('')}>清除归属</button>}
    </div>
    <button type="button" className="af-trigger" ref={trigger} aria-expanded={open} aria-controls={open ? id : undefined}
      aria-label={'势力归属 ' + (affiliationLabel(value) || '未选择')} onClick={() => open ? close() : setOpen(true)}>
      <span>{path ? parts.map((part, i) => <span key={i} style={{ marginLeft: i * 14 }}>
        {i === 0 && <Icon name="nation" />}{part}
      </span>) : '选择势力'}</span>
      <Icon name="right" />
    </button>
    {open && <div className="af-picker" id={id}>
      {parent === null ? <>
        <ul aria-label="归属树">{roots.map(node =>
          <Branch key={node.path} node={node} value={path} change={choose} add={add} />)}</ul>
        <button type="button" className="af-new" onClick={() => add('')}><Icon name="plus" />新增顶级势力</button>
      </> : <form onSubmit={e => {
        e.preventDefault()
        if (valid) choose([parent, ...affiliationParts(name)].filter(Boolean).join('-'))
      }}>
        <label>{parent ? affiliationLabel(parent) + ' 的下级势力' : '新增顶级势力'}
          <input autoFocus value={name} placeholder="势力名称" onChange={e => setName(e.target.value)} />
        </label>
        <small>可用短横线「-」分隔多级名称</small>
        <div>
          <button type="button" className="ed-action" onClick={() => setParent(null)}>返回</button>
          <button type="submit" className="ed-action" disabled={!valid}>添加并选中</button>
        </div>
      </form>}
    </div>}
  </div>
}
