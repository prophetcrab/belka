import { useEffect, useMemo, useRef, useState } from 'react'
import { FORTRESS_WORLD, ROYAL_ORBIT } from '../../../data/worldOptions'
import { orbitParts, type OrbitPart } from '../../../data/royalModels'
import { randomStream } from '../../../galaxy/starField'
import { Icon, IconButton } from '../EditorIcon'
import { royalPair, satelliteSystem, type Body, type SelectBody, type System } from './layout'
import SystemPlan from './SystemPlan'
import SystemScene from './SystemScene'

type Props = { system: System; overview?: System; selected?: Body; select: SelectBody; wide: boolean; expand: () => void }

function StarDust() {
  const dust = useMemo(() => {
    const random = randomStream(312)
    return Array.from({ length: 860 }, (_, i) => <circle key={i} cx={random() * 1000} cy={random() * 900}
      r={.35 + random() ** 5 * 1.22} fill={i % 3 ? '#adceff' : '#fff7de'} opacity={.17 + random() ** 2 * .68} />)
  }, [])
  return <svg className="sys-dust" viewBox="0 0 1000 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">{dust}</svg>
}

export default function SystemPreview({ system, overview, selected, select, wide, expand }: Props) {
  const pair = useMemo(() => royalPair(system, selected), [system, selected])
  const parent = selected?.parent ?? (selected?.kind === 'planet' ? selected.index : -1)
  const satellites = useMemo(() => overview && parent >= 0 ? satelliteSystem(system, parent) : undefined,
    [overview, parent, system])
  const [local, setLocal] = useState(false)
  const [view, setView] = useState<'plan' | 'system' | 'solo' | 'pair'>(pair ? 'pair' : 'plan')
  const [trueScale, setTrueScale] = useState(false)
  const [part, setPart] = useState<OrbitPart>()
  const [playing, setPlaying] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [labels, setLabels] = useState(true)
  const [cityLabels, setCityLabels] = useState(false)
  const [reset, setReset] = useState(0)
  const three = view !== 'plan'
  const single = !!selected && (view === 'solo' || view === 'pair')
  const inOrbit = !!satellites && (local || selected?.kind === 'moon')
  const visible = inOrbit ? satellites : overview ?? system
  const scope = inOrbit ? satellites.bodies[0].id : 'all'
  const combined = view === 'pair' ? pair : undefined
  const orbitOnly = view === 'solo' && selected?.type === ROYAL_ORBIT
  const count = system.bodies.filter(b => b.type === ROYAL_ORBIT).length
  const previous = useRef(count)
  function showAll() {
    if (selected?.kind === 'moon' && satellites) select(satellites.bodies[0])
    setLocal(false)
    setView(three ? 'system' : 'plan')
  }

  useEffect(() => {
    if (pair && count > previous.current) setView('pair')
    else if (view === 'pair' && !pair) setView(selected ? 'solo' : 'system')
    else if (view === 'solo' && !selected) setView('system')
    if (!orbitOnly) setPart(undefined)
    previous.current = count
  }, [count, pair, selected, view, orbitOnly])
  return <main className="sys-preview">
    <div className="sys-tools">
      <div className="sys-switch" role="group" aria-label="预览方式">
        <button aria-pressed={!three} onClick={() => setView('plan')}>2D 平面</button>
        <button aria-pressed={view === 'system'} onClick={() => setView('system')}>3D 星系</button>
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
        ? <SystemScene reset={reset} system={visible} selected={selected} select={select} solo={single}
            pair={combined} part={orbitOnly ? part : undefined} trueScale={trueScale}
            labels={labels} cityLabels={cityLabels} playing={playing} />
        : <><StarDust /><SystemPlan key={scope + reset} system={visible} selected={selected} select={select} labels={labels} /></>}
      {!single && satellites && <div className="sys-switch sys-orbit-parts" role="group" aria-label="预览范围">
        <button aria-pressed={!inOrbit} onClick={showAll}>全星系</button>
        <button aria-pressed={inOrbit} onClick={() => setLocal(true)}>
          {satellites.bodies[0].name} · 卫星系统
        </button>
      </div>}
      {orbitOnly && <div className="sys-switch sys-orbit-parts" role="group" aria-label="轨道建筑特写">
        <button aria-pressed={!part} onClick={() => setPart(undefined)}>全景</button>
        {orbitParts.map(name => <button key={name} aria-pressed={part === name} onClick={() => setPart(name)}>
          {name}
        </button>)}
      </div>}
    </div>
    <div className="sys-tools sys-preview-caption">
      {pair ? <>
        <div className="sys-switch" role="group" aria-label="王庭世界模型">
          <button aria-pressed={!!combined} onClick={() => setView('pair')}>3D 组合</button>
          <button aria-pressed={view === 'solo' && selected === pair[0]}
            onClick={() => { select(pair[0]); setView('solo') }}>主星</button>
          <button aria-pressed={view === 'solo' && selected === pair[1]}
            onClick={() => { select(pair[1]); setView('solo') }}>轨道建筑群</button>
        </div>
        {combined && <button className="ed-action" aria-pressed={trueScale} onClick={() => setTrueScale(!trueScale)}
          title={trueScale ? '放大主星以查看细节' : '按主星和轨道建筑群的外缘直径显示'}>
          {trueScale ? '设定比例' : '示意比例'}
        </button>}
      </> : <>
        {single && selected?.type === FORTRESS_WORLD && !!selected.cities?.length
          ? <button className="ed-action" aria-pressed={cityLabels} onClick={() => setCityLabels(!cityLabels)}>
              <Icon name="label" />城市名称
            </button>
          : <span>{three ? '拖动旋转' : '拖动平移'}　·　滚轮缩放　·　直径压缩显示</span>}
        {selected && <button className="ed-action" onClick={single ? showAll : () => setView('solo')}>
          <Icon name={single ? 'route' : 'world'} />{single ? '查看全系' : selected.belt ? '3D 带区特写' : '3D 单体模型'}
        </button>}
      </>}
    </div>
  </main>
}
