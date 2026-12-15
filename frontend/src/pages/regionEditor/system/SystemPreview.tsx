import { useEffect, useMemo, useState } from 'react'
import { randomStream } from '../../../galaxy/starField'
import { Icon, IconButton } from '../EditorIcon'
import type { Body, SelectBody, System } from './layout'
import SystemPlan from './SystemPlan'
import SystemScene from './SystemScene'

type Props = { system: System; selected?: Body; select: SelectBody; wide: boolean; expand: () => void }

function StarDust() {
  const dust = useMemo(() => {
    const random = randomStream(312)
    return Array.from({ length: 860 }, (_, i) => <circle key={i} cx={random() * 1000} cy={random() * 900}
      r={.35 + random() ** 5 * 1.22} fill={i % 3 ? '#adceff' : '#fff7de'} opacity={.17 + random() ** 2 * .68} />)
  }, [])
  return <svg className="sys-dust" viewBox="0 0 1000 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">{dust}</svg>
}

export default function SystemPreview({ system, selected, select, wide, expand }: Props) {
  const [three, setThree] = useState(false)
  const [solo, setSolo] = useState(false)
  const [playing, setPlaying] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [labels, setLabels] = useState(true)
  const [reset, setReset] = useState(0)
  const single = !!selected && solo && three
  useEffect(() => {
    if (!selected) setSolo(false)
  }, [selected])
  return <main className="sys-preview">
    <div className="sys-tools">
      <div className="sys-switch" role="group" aria-label="预览方式">
        <button aria-pressed={!three} onClick={() => { setThree(false); setSolo(false) }}>2D 平面</button>
        <button aria-pressed={three} onClick={() => { setThree(true); setSolo(false) }}>3D 星系</button>
      </div>
      <div>
        {three && <button className="sys-play" onClick={() => setPlaying(!playing)}>{playing ? '暂停' : '播放'}</button>}
        {!single && <IconButton icon="label" title="天体名称" aria-pressed={labels} onClick={() => setLabels(!labels)} />}
        <IconButton icon="fit" title="重置预览" onClick={() => setReset(reset + 1)} />
        <IconButton icon="panel" title={wide ? '返回编辑' : '展开预览'} aria-pressed={wide} onClick={expand} />
      </div>
    </div>
    <div className="sys-cosmos">
      {three
        ? <SystemScene reset={reset} system={system} selected={selected} select={select} solo={single} labels={labels} playing={playing} />
        : <><StarDust /><SystemPlan key={reset} system={system} selected={selected} select={select} labels={labels} /></>}
    </div>
    <div className="sys-tools sys-preview-caption">
      <span>{three ? '拖动旋转' : '拖动平移'}　·　滚轮缩放　·　直径压缩显示</span>
      {selected && <button className="ed-action" onClick={() => { setThree(true); setSolo(!single) }}>
        <Icon name={single ? 'route' : 'world'} />{single ? '查看全系' : selected.belt ? '3D 带区特写' : '3D 单体模型'}
      </button>}
    </div>
  </main>
}
