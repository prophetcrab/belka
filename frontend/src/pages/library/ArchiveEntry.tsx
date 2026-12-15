import type { ArchiveDoc } from '../../types/archive'
import { archiveReference, entryKeywords, type SearchSnippet } from './catalog'

export function ArchiveReference({ code }: { code: string }) {
  const { collection, number } = archiveReference(code)
  return (
    <span className="archive-reference">
      <svg aria-hidden="true" viewBox="0 0 20 20" width="17" height="17" fill="none"
        stroke="currentColor" strokeWidth="1.35" strokeLinejoin="round" strokeLinecap="round">
        <path d="M2 7V4.5A1.5 1.5 0 0 1 3.5 3H8l2 2h6.5A1.5 1.5 0 0 1 18 6.5V7M2 7h16v8.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 2 15.5Z" />
        <path d="M5 10.5h5" />
      </svg>
      {collection}
      {number && <span>{number}</span>}
    </span>
  )
}

export default function ArchiveEntry({ doc, selected, keyword, terms, snippet, onRead, onFilter }: {
  doc: ArchiveDoc
  selected: boolean
  keyword: string | null
  terms: string[]
  snippet?: SearchSnippet
  onRead: () => void
  onFilter: (keyword: string | null) => void
}) {
  return (
    <article className="archive-record" data-history={doc.code.startsWith('史·') || undefined}>
      <ArchiveReference code={doc.code} />
      <h4>
        <button className="archive-entry" aria-current={selected || undefined} onClick={onRead}>
          {doc.title}
        </button>
      </h4>
      {snippet ? (
        <p>{snippet.before}<mark>{snippet.hit}</mark>{snippet.after}</p>
      ) : doc.excerpt && <p>{doc.excerpt}</p>}
      <footer>
        {entryKeywords(doc.keywords, keyword, terms).map(name => (
          <button key={name} title={name} aria-pressed={keyword === name} onClick={() => onFilter(keyword === name ? null : name)}>
            {name}
          </button>
        ))}
        <svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true">
          <path d="M3 10h14m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </footer>
    </article>
  )
}
