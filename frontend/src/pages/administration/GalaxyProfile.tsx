import { useMemo, useState } from 'react'
import { getGeography } from '../../api/content'
import type { GeographySection } from '../../data/geography'
import { useResource } from '../../hooks/useResource'
import type { StarRegion } from '../../types/map'
import GalaxyPlate from './GalaxyPlate'
import { stellarSurvey } from './galaxySurvey'
import './galaxyProfile.css'

const percent = new Intl.NumberFormat('zh-CN', { style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2 })
const count = new Intl.NumberFormat('zh-CN')

function Survey({ regions }: { regions: StarRegion[] }) {
  const { disk, all, inner, area } = useMemo(() => stellarSurvey(regions), [regions])
  const measures = [
    { label: '可见盘面', ratio: area },
    { label: '星盘与旋臂样本', ratio: disk.inside / disk.total },
    { label: '全部恒星样本', ratio: all.inside / all.total },
  ]
  return (
    <section className="galaxy-survey">
      <h4>帝国疆域占比 <span>星盘正投影</span></h4>
      <dl>
        {measures.map(({ label, ratio }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{percent.format(ratio)}</dd>
            <i aria-hidden="true"><span style={{ width: ratio * 100 + '%' }} /></i>
          </div>
        ))}
      </dl>
      <p>距银心 10 万光年以内的区域只占盘面的 {Math.round(inner.area * 100)}%，却集中了全图 {percent.format(inner.sample)} 的恒星样本。</p>
      <details>
        <summary>星图采样说明</summary>
        <p>盘面面积以直径 50 万光年的圆盘为基准。星盘与旋臂的 {count.format(disk.total)} 个样本中，
          {count.format(disk.inside)} 个投影落在帝国境内。计入核球、星晕、星协等光源后，境内样本为
          {' '}{count.format(all.inside)} 个，全图共 {count.format(all.total)} 个。
          星图优先呈现亮星，样本占比不能直接换算成帝国所辖恒星总数。</p>
      </details>
    </section>
  )
}

function Chapters({ sections }: { sections: GeographySection[] }) {
  const [index, setIndex] = useState(0)
  const current = sections[index]
  if (!current) return null
  return (
    <section className="galaxy-chapters">
      <div role="group" aria-label="天文专题">
        {sections.map(({ title }, i) => (
          <button key={title} aria-pressed={i === index} onClick={() => setIndex(i)}>{title}</button>
        ))}
      </div>
      <article key={current.title} aria-label={current.title}>
        <ul>{current.items?.map(item => <li key={item}>{item}</li>)}</ul>
        <p>{current.body}</p>
      </article>
    </section>
  )
}

export default function GalaxyProfile({ regions }: { regions: StarRegion[] }) {
  const { data, error } = useResource(getGeography, 'g_galaxy')
  return (
    <div className="detail-scroll galaxy-profile">
      <section className="galaxy-hero">
        <div>
          <h3><span>M34</span> 贝尔卡银河</h3>
          {data ? <>
            <strong>{data.subtitle}</strong>
            <p>{data.description}</p>
            <dl>{data.stats.map(({ label, value }) => (
              <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
            ))}</dl>
          </> : <p role="status">{error ? '天文档案读取失败，请检查后端服务。' : '正在读取天文档案…'}</p>}
        </div>
        <GalaxyPlate regions={regions} />
      </section>
      {regions.length > 0 && <Survey regions={regions} />}
      {data && <Chapters sections={data.sections} />}
    </div>
  )
}
