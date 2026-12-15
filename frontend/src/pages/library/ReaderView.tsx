import type { ArchiveDoc } from '../../types/archive'
import { CardBlocks, hasCards } from './CardBlocks'
import { ArchiveReference } from './ArchiveEntry'

export default function ReaderView({ doc, onBack, onKeyword }: {
  doc: ArchiveDoc
  onBack: () => void
  onKeyword: (keyword: string) => void
}) {
  const content = doc.content?.trim()
  return (
    <>
      <div className="detail-heading archive-heading">
        <button className="detail-back" onClick={onBack} autoFocus>◂ 返回目录</button>
        <ArchiveReference code={doc.code} />
      </div>
      <article className="detail-scroll archive-reader" tabIndex={0}>
        <h3>{doc.title}</h3>
        <div className="archive-tags">
          {doc.keywords.map(name => (
            <button key={name} onClick={() => onKeyword(name)}>{name}</button>
          ))}
        </div>
        {!content ? <p>（本文暂无正文）</p> : hasCards(content) ? (
          <CardBlocks content={content} />
        ) : content.split(/\n{2,}/).map((block, i) => {
          const text = block.trim()
          const heading = text.match(/^(#{1,4})\s+(.+)$/)
          if (heading) {
            const Heading = heading[1].length <= 2 ? 'h4' : heading[1].length === 3 ? 'h5' : 'h6'
            return <Heading key={i}>{heading[2]}</Heading>
          }
          const lines = text.split('\n').map(line => line.trim()).filter(Boolean)
          if (lines.length && lines.every(line => /^[-·]\s/.test(line))) {
            return <ul key={i}>{lines.map((line, j) => <li key={j}>{line.replace(/^[-·]\s*/, '')}</li>)}</ul>
          }
          return <p key={i}>{text}</p>
        })}
      </article>
    </>
  )
}
