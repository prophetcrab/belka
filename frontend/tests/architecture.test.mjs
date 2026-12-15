import assert from 'node:assert/strict'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import test from 'node:test'
import ts from 'typescript'
import { assetUrl } from '../src/assets/urls.ts'

const src = resolve(import.meta.dirname, '../src')
const files = readdirSync(src, { recursive: true }).map(f => f.replaceAll('\\', '/'))

test('组件不直接发请求、拼接 API 地址或注入样式表，基础层不依赖视图', () => {
  for (const file of files.filter(f => /\.tsx?$/.test(f))) {
    const text = readFileSync(join(src, file), 'utf8')
    if (file !== 'api/client.ts') assert.doesNotMatch(text, /\bfetch\s*\(/, file)
    if (!file.startsWith('api/')) assert.doesNotMatch(text, /['"`]\/api(?:\/|['"`])/, file)
    if (file.endsWith('.tsx')) assert.doesNotMatch(text, /<style\b|['"`]\/(?:gallery|Character|textures)\//, file)
    const layer = file.split('/')[0]
    if (!['api', 'data', 'types', 'styles', 'assets', 'galaxy'].includes(layer)) continue
    for (const { fileName } of ts.preProcessFile(text).importedFiles) {
      if (!fileName.startsWith('.')) continue
      const target = resolve(dirname(join(src, file)), fileName)
      const forbidden = layer === 'galaxy' ? ['pages'] : ['pages', 'galaxy', 'components', 'sidebar', 'hooks']
      if (layer === 'data' || layer === 'types') forbidden.push('api', 'styles', 'assets')
      const [dependency] = relative(src, target).split(sep)
      assert.ok(!forbidden.includes(dependency), file + ' → ' + fileName)
    }
  }
})

test('资源路径统一解析，头像、徽章、画廊原图和缩略图存在且大小写一致', () => {
  const entries = readdirSync(join(src, '../public'), { recursive: true }).map(f => '/' + f.replaceAll('\\', '/'))
  const paths = readFileSync(join(src, 'assets/urls.ts'), 'utf8')
  const avatars = Array.from(paths.matchAll(/'(\/Character\/[^']+)'/g), m => m[1])
  assert.ok(avatars.length > 0)
  const gallery = JSON.parse(readFileSync(join(src, '../../backend/data/seeds/gallery.json'), 'utf8'))
  for (const path of [...avatars, ...gallery.flatMap(g => [g.image_url, g.thumb_url]).filter(Boolean)]) {
    assert.ok(entries.includes(assetUrl(path)), path)
  }
  assert.ok(existsSync(join(src, 'assets/astral-ranger.png')))
  assert.equal(assetUrl('gallery/example.jpg'), '/gallery/example.jpg')
  for (const url of ['https://example.org/a.jpg', '//example.org/a.jpg', 'blob:demo', 'data:image/png;base64,abc']) {
    assert.equal(assetUrl(url), url)
  }
})
