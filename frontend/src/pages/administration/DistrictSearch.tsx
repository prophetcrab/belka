import { useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { searchDistricts, type DistrictLabel } from './searchDistricts'

export default function DistrictSearch({ cells, selected, locate }: {
  cells: DistrictLabel[]
  selected: number | null
  locate: (index: number | null) => void
}) {
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const [query, setQuery] = useState<string | null>(null)
  const [cursor, setCursor] = useState(0)
  const results = useMemo(() => searchDistricts(cells, query ?? ''), [cells, query])
  const active = results[cursor]
  const choice = selected === null ? undefined : cells[selected]
  const label = choice?.named && choice.code ? choice.code + ' · ' + choice.name : choice?.name
  const open = query !== null

  useLayoutEffect(() => {
    const row = list.current?.children[cursor]
    if (row) row.scrollIntoView({ block: 'nearest' })
  }, [cursor, results, open])

  function choose(index: number) {
    input.current?.blur()
    locate(index)
  }
  function keyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.nativeEvent.isComposing) return
    if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      e.currentTarget.blur()
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (active !== undefined) choose(active)
    } else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && results.length) {
      e.preventDefault()
      setCursor((cursor + results.length + (e.key === 'ArrowDown' ? 1 : -1)) % results.length)
    }
  }
  return (
    <div className="atlas-locate">
      <svg width="16" height="16" viewBox="0 0 20 20" stroke="currentColor" strokeWidth="1.6" fill="none" aria-hidden="true">
        <circle cx="8" cy="8" r="5.7" /><path d="M12.5 12.5L18 18" />
      </svg>
      <input ref={input} role="combobox" aria-label="搜索航区" aria-autocomplete="list" aria-expanded={open}
        aria-controls={open ? id : undefined} aria-activedescendant={open && active !== undefined ? id + '-' + active : undefined}
        autoComplete="off" placeholder="搜索航区名称或编号" value={query ?? label ?? ''}
        onFocus={() => { setQuery(''); setCursor(selected ?? 0) }}
        onBlur={() => setQuery(null)} onKeyDown={keyDown}
        onChange={e => { setQuery(e.target.value); setCursor(0) }} />
      {(query || choice) && <button type="button" aria-label="清除搜索" onMouseDown={e => e.preventDefault()}
        onClick={() => {
          if (choice) locate(null)
          if (open) { setQuery(''); setCursor(0) }
        }}>×</button>}
      {open && (
        <ul ref={list} id={id} role="listbox" aria-label="航区搜索结果" onMouseDown={e => e.preventDefault()}>
          {results.map(index => {
            const { name, code, named } = cells[index]
            return <li key={index} role="option" id={id + '-' + index} aria-selected={index === active}
              onClick={() => choose(index)}>
              {named && code && <span>{code}</span>}{name}
            </li>
          })}
          {!results.length && <li role="option" aria-disabled="true">当前星区没有匹配的航区</li>}
        </ul>
      )}
    </div>
  )
}
