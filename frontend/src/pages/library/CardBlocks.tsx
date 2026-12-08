/** 结构化正文：编制表 / 规格表的解析与渲染 */

/** 结构化正文：分组的卡片式清单（编制表/规格表）
 *  "## 分组标题" 起分组，"# 卡片标题" 起卡片，"标签：值" 作条目，"总计：X" 作徽标 */
interface DataEntry { label: string; value: string }
interface DataCard { title: string; badge?: string; entries: DataEntry[]; featured?: boolean }
interface DataSection { title: string; cards: DataCard[] }

/** 判断正文是否为卡片式结构（含 "# " 标题行） */
function hasCards(content: string): boolean {
  return /(^|\n)#\s/.test(content || '')
}

/** 解析正文为分组卡片 */
function parseSections(content: string): { sections: DataSection[]; bare: DataCard[] } {
  const blocks = (content || '').split(/\n{2,}/).map(s => s.trim()).filter(Boolean)
  const sections: DataSection[] = []
  const bare: DataCard[] = []
  let cur: DataSection | null = null

  const parseCard = (block: string, featured: boolean): DataCard => {
    const lines = block.split('\n').map(s => s.trim()).filter(Boolean)
    let rest = lines, title = ''
    if (lines[0].startsWith('#') && !lines[0].startsWith('##')) { title = lines[0].replace(/^#\s*/, ''); rest = lines.slice(1) }
    const entries: DataEntry[] = []
    let badge: string | undefined
    for (const ln of rest) {
      // 编号行（注记条目）整行为正文
      if (/^\d+[.、)]/.test(ln)) { entries.push({ label: '', value: ln }); continue }
      const m = ln.match(/^([^：:]{1,40})[：:]\s*(.*)$/)
      if (!m) { entries.push({ label: '', value: ln }); continue }
      const label = m[1].trim(), value = m[2].trim()
      if (/^(总计|合计)$/.test(label)) { badge = value; continue }
      // 过长的「标签」实为整句，整行显示
      if (label.length > 16) { entries.push({ label: '', value: ln }); continue }
      entries.push({ label, value })
    }
    return { title, badge, entries, featured }
  }

  for (const block of blocks) {
    if (block.startsWith('##')) {
      cur = { title: block.replace(/^##\s*/, ''), cards: [] }
      sections.push(cur)
      continue
    }
    const head = block.split('\n')[0].replace(/^#\s*/, '').trim()
    const card = parseCard(block, /总部$/.test(head) || /^注\s*\d/.test(head))
    if (cur) cur.cards.push(card); else bare.push(card)
  }
  return { sections, bare }
}

/** 分组卡片渲染 */
function CardBlocks({ content }: { content: string }) {
  const { sections, bare } = parseSections(content)

  const renderCard = (c: DataCard, i: number) => (
    <section key={i} className={`data-card${c.featured ? ' data-card--wide' : ''}`}>
      <header className="data-card-head">
        <span className="data-card-title">{c.title}</span>
        {c.badge && <span className="data-card-badge">{c.badge}</span>}
      </header>
      <div className="data-card-body">
        {c.entries.map((e, j) => (
          e.label
            ? <div key={j} className="data-row">
                <span className="data-k">{e.label}</span>
                <span className="data-v">{e.value || '—'}</span>
              </div>
            : <div key={j} className="data-full">{e.value}</div>
        ))}
      </div>
    </section>
  )

  return (
    <>
      {sections.map((sec, si) => {
        const hasFeatured = sec.cards.some(c => c.featured)
        return (
          <div key={si} className="data-section">
            <div className="data-section-head">{sec.title}</div>
            <div className={`data-grid${hasFeatured ? ' data-grid--command' : ''}`}>{sec.cards.map(renderCard)}</div>
          </div>
        )
      })}
      {bare.length > 0 && <div className="data-grid">{bare.map(renderCard)}</div>}
    </>
  )
}

export { hasCards, CardBlocks }
