import { useEffect, useMemo, useRef, useState } from 'react'
import { useResource } from '../../hooks/useResource'
import { fetchDocs } from '../../api/archive'
import type { ArchiveDoc } from '../../types/archive'
import DetailFrame, { type PanelProps } from '../detail/DetailFrame'
import ArchiveEntry from './ArchiveEntry'
import { searchCatalog } from './catalog'
import ReaderView from './ReaderView'
import './library.css'

function ArchiveSearch({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <div className="archive-search" role="search" aria-label="大书库">
      <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" stroke="currentColor"
        strokeWidth="1.6" strokeLinecap="round" fill="none">
        <circle cx="8.5" cy="8.5" r="5.8" />
        <path d="m13 13 4.5 4.5" />
      </svg>
      <input ref={input} type="search" aria-label="检索档案" placeholder="检索档案全文"
        title="搜索标题、关键词、档号、正文和摘要，多个词用空格分隔"
        autoComplete="off" value={value} onChange={e => onChange(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Escape' && value && !e.nativeEvent.isComposing) {
            e.preventDefault()
            onChange('')
          }
        }} />
      {value && (
        <button aria-label="清空检索" onClick={() => { onChange(''); input.current?.focus() }}>×</button>
      )}
    </div>
  )
}

const loadCatalog = (signal: AbortSignal) => fetchDocs(undefined, signal)

export default function LibraryPanel({ anchor, onClose, docCode }: PanelProps & { docCode?: string }) {
  const { data: docs, error: failed } = useResource(loadCatalog)
  const [keyword, setKeyword] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [reading, setReading] = useState<ArchiveDoc | null>(null)
  const [selected, setSelected] = useState<number | null>(null)
  const list = useRef<HTMLDivElement>(null)
  const { matches, index, terms, snippets } = useMemo(() => searchCatalog(docs ?? [], query), [docs, query])
  const visible = keyword ? matches.filter(doc => doc.keywords.includes(keyword)) : matches
  const filtered = !!keyword || terms.length > 0

  function read(doc: ArchiveDoc) {
    setSelected(doc.id)
    setReading(doc)
  }

  function filter(next: string | null, text = query) {
    setReading(null)
    setKeyword(next)
    setQuery(text)
    if (list.current) list.current.scrollTop = 0
  }

  useEffect(() => {
    const target = docCode && docs?.find(item => item.code === docCode)
    if (target) read(target)
  }, [docCode, docs])

  const back = () => setReading(null)
  function escape() {
    if (reading) back()
    else if (query) filter(keyword, '')
    else if (keyword) filter(null)
    else onClose()
  }

  return (
    <DetailFrame anchor={anchor} title="大书库" onClose={onClose} onEscape={escape}
      headerActions={<ArchiveSearch value={query} onChange={text => filter(keyword, text)} />}>
      <nav aria-label="关键词" className="detail-nav archive-nav" key={query}>
        <div className="archive-index">
          <button aria-current={!keyword || undefined} onClick={() => filter(null)}>
            全部<small>{docs && matches.length}</small>
          </button>
          {keyword && !visible.length && (
            <button aria-current="true" onClick={() => filter(null)}>{keyword}<small>0</small></button>
          )}
          {index.map(({ name, count }) => (
            <button key={name} aria-current={keyword === name || undefined}
              onClick={() => filter(keyword === name ? null : name)}>
              {name}<small>{count}</small>
            </button>
          ))}
        </div>
      </nav>
      <section className="detail-section">
        {reading && <ReaderView doc={reading} onBack={back} onKeyword={filter} />}
        <div className="collection-list" hidden={!!reading}>
          <div className="detail-heading archive-heading">
            <h3>{keyword ?? (terms.length ? '检索结果' : '档案目录')}</h3>
            {filtered && <button className="detail-back" onClick={() => filter(null, '')}>清除筛选</button>}
            {docs && <span className="collection-count" role="status">共 {visible.length} 份</span>}
          </div>
          <div className="detail-scroll archive-results" ref={list}>
            {visible.length ? visible.map(doc => (
              <ArchiveEntry key={doc.id} doc={doc} selected={selected === doc.id} keyword={keyword}
                terms={terms} snippet={snippets.get(doc)} onRead={() => read(doc)} onFilter={filter} />
            )) : (
              <p className="detail-message" role="status">
                {failed ? '档案读取失败' : !docs ? '读取中…' : filtered ? '没有匹配的档案' : '库中暂无档案'}
              </p>
            )}
          </div>
        </div>
      </section>
    </DetailFrame>
  )
}
