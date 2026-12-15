import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { deleteWorld, saveWorld } from '../../api/map'
import type { RegionRecord, World } from '../../types/map'
import { saveChanges, worldRecord, type EditorData } from './editorData'

export function useEditorData(initial: EditorData) {
  const [nations, setNations] = useState(initial.nations)
  const [regions, setRegions] = useState(initial.regions)
  const [districts, setDistricts] = useState(initial.districts)
  const [routes, setRoutes] = useState(initial.routes)
  const [worlds, setWorlds] = useState(initial.worlds)
  const [saveError, setSaveError] = useState('')
  const drawing = useMemo(() => ({ nations, regions, districts, routes }), [nations, regions, districts, routes])
  const saved = useRef(drawing)
  const pending = useRef(Promise.resolve())

  const save = useCallback(() => {
    // 串行提交快照，避免慢请求覆盖后续编辑。失败时保留上次成功的基线。
    pending.current = pending.current.then(async () => {
      await saveChanges(saved.current, drawing)
      saved.current = drawing
      setSaveError('')
    }).catch(error => setSaveError('自动保存失败：' + error.message))
  }, [drawing])

  const latest = useRef(save)
  useEffect(() => {
    latest.current = save
    if (drawing === saved.current) return
    const timer = setTimeout(save, 600)
    return () => clearTimeout(timer)
  }, [drawing, save])

  // 在站内切换页面时提交尚未到达防抖时间的编辑。
  useEffect(() => () => latest.current(), [])

  const allVertices = useMemo(() => Object.fromEntries(
    regions.map(r => [r.region_id, r.vertices ?? []])
  ), [regions])

  function updateRegion(id: string, patch: Pick<Partial<RegionRecord>, 'name' | 'color'>) {
    setRegions(prev => prev.map(r => r.region_id === id ? { ...r, ...patch } : r))
  }

  async function storeWorld(key: string, index: number, world: World) {
    await saveWorld(worldRecord(key, world))
    setWorlds(prev => ({ ...prev, [key]: prev[key].map((w, i) => i === index ? world : w) }))
  }

  async function removeWorld(regionId: string, owner: string, name: string) {
    const key = `${regionId}/${owner}`
    if (name) await deleteWorld(regionId, owner, name)
    setWorlds(prev => ({ ...prev, [key]: prev[key].filter(w => w.name !== name) }))
  }

  return {
    nations, setNations, regions, setRegions, districts, setDistricts, routes, setRoutes,
    worlds, setWorlds, allVertices, updateRegion, storeWorld, removeWorld, saveError, retrySave: save,
  }
}
