import assert from 'node:assert/strict'
import test from 'node:test'
import { archiveReference, entryKeywords, searchCatalog } from '../src/pages/library/catalog.ts'

const catalog = [
  { code: '技·001', title: '超光速航行技术', keywords: ['技术', '星际航行', '魔法'] },
  { code: '史·001', title: '帝国的建立', keywords: ['历史', '贝尔卡帝国'] },
  { code: '史·023', title: '贝尔卡帝国简史', keywords: ['历史', '政治', '贝尔卡帝国'] },
]

test('编号展开为档案类别和序号，保留自定义编号及未编号档案', () => {
  assert.deepEqual(archiveReference('技·001'), { collection: '技术档案', number: '第 001 号' })
  assert.deepEqual(archiveReference('史·023'), { collection: '历史档案', number: '第 023 号' })
  assert.equal(archiveReference('M34-A').number, 'M34-A')
  assert.equal(archiveReference('').number, '')
})

test('可按原编号、全角序号、标题和跨字段组合词检索', () => {
  for (const query of ['史·023', '第０２３号', '简史', '历史档案  001', '政治　帝国']) {
    const { matches } = searchCatalog(catalog, query)
    assert.deepEqual(matches, [query.endsWith('001') ? catalog[1] : catalog[2]])
  }
  assert.deepEqual(searchCatalog(catalog, '历史 魔法').matches, [])
  assert.deepEqual(searchCatalog(catalog, '   ').matches, catalog)
})

test('关键词计数只包含命中文档，标签优先显示当前筛选和检索词', () => {
  const { index } = searchCatalog(catalog, '帝国')
  assert.equal(index.find(k => k.name === '贝尔卡帝国').count, 2)
  assert.ok(!index.some(k => k.name === '技术'))
  const tags = ['技术', '星际航行', '航行技术', '引擎', '魔法']
  assert.deepEqual(entryKeywords(tags, '魔法', ['引擎']), ['魔法', '引擎', '技术'])
  assert.equal(tags[0], '技术')
})

test('检索正文中的词语，按命中位置截取原文，保留原始大小写和全角字符', () => {
  const doc = { ...catalog[0], content: '前文'.repeat(60) + '量子概率映射理论（Ｍ34）', excerpt: '档案摘要' }
  const { matches, snippets, index } = searchCatalog([doc, ...catalog], '技·001 量子概率 m34')
  assert.deepEqual(matches, [doc])
  assert.equal(snippets.get(doc).hit, '量子概率')
  assert.equal(snippets.get(doc).after, '映射理论（Ｍ34）')
  assert.equal(index.find(k => k.name === '技术').count, 1)
  assert.equal(searchCatalog([doc], 'M34').snippets.get(doc).hit, 'Ｍ34')
  assert.equal(searchCatalog([doc], '技术').snippets.size, 0)
})

test('允许跨摘要、关键词和正文组合检索，但所有词必须来自同一份档案', () => {
  const doc = { ...catalog[1], content: '## 行星时代\n\n# 统一历程', excerpt: '领主割据' }
  const entries = [doc, { ...catalog[0], content: '量子滑流', excerpt: '' }]
  assert.deepEqual(searchCatalog(entries, '历史 领主割据 统一历程').matches, [doc])
  assert.deepEqual(searchCatalog(entries, '行星时代 量子滑流').matches, [])
  assert.equal(searchCatalog(entries, '领主').snippets.get(doc).hit, '领主')
  assert.equal(searchCatalog(entries, '  ').snippets.size, 0)
})
