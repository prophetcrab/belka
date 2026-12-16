import { useCallback, useEffect, useRef, useState } from 'react'
import { deleteWorld, moveWorld, saveDistrictInfo, saveWorld } from '../../api/map'
import type { DistrictInfo, RegionRecord, SpacePoint, World } from '../../types/map'
import { renameDistrict, saveChanges, worldRecord, type Drawing, type EditorData } from './editorData'

export function useEditorData(initial: EditorData) {
  const [drawing, setDrawing] = useState<Drawing>(() => ({
    nations: initial.nations, regions: initial.regions, districts: initial.districts, routes: initial.routes,
  }))
  function editLayer<K extends keyof Drawing>(key: K) {
    return (update: (layer: Drawing[K]) => Drawing[K]) =>
      setDrawing(prev => ({ ...prev, [key]: update(prev[key]) }))
  }
  const setNations = editLayer('nations')
  const setRegions = editLayer('regions')
  const setDistricts = editLayer('districts')
  const setRoutes = editLayer('routes')
  const [worlds, setWorlds] = useState(initial.worlds)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [stored, setStored] = useState(drawing)
  const saved = useRef(drawing)
  const dirty = drawing !== stored
  const pending = useRef(Promise.resolve())

  const save = useCallback(() => {
    // 串行提交快照，避免慢请求覆盖后续编辑。失败时保留上次成功的基线。
    pending.current = pending.current.then(async () => {
      if (drawing === saved.current) return
      setSaving(true)
      try {
        await saveChanges(saved.current, drawing)
        saved.current = drawing
        setStored(drawing)
        setSaveError('')
      } catch (error) {
        setSaveError('自动保存失败：' + (error as Error).message)
      } finally {
        setSaving(false)
      }
    })
    return pending.current
  }, [drawing])

  const latest = useRef(save)
  useEffect(() => {
    latest.current = save
    if (!dirty) return
    const timer = setTimeout(save, 600)
    return () => clearTimeout(timer)
  }, [dirty, save])

  // 在站内切换页面时提交尚未到达防抖时间的编辑。
  useEffect(() => () => { void latest.current() }, [])

  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  function updateRegion(id: string, patch: Pick<Partial<RegionRecord>, 'name' | 'color'>) {
    setRegions(prev => prev.map(r => r.region_id === id ? { ...r, ...patch } : r))
  }

  function removeRegion(id: string) {
    // 与数据库的星区级联删除保持一致，避免同名重建时出现已删除的航区和世界。
    setRegions(prev => prev.filter(r => r.region_id !== id))
    setDistricts(({ [id]: removed, ...rest }) => rest)
    setRoutes(({ [id]: removed, ...rest }) => rest)
    setWorlds(prev => Object.fromEntries(Object.entries(prev).filter(([key]) => !key.startsWith(id + '/'))))
  }

  async function storeDistrict(region: string, previous: string, name: string, info: Partial<DistrictInfo>) {
    // 先落盘旧名下的手绘边界，包括刚创建、还在等待自动保存的航区。
    if (dirty) {
      await save()
      if (saved.current !== drawing) throw new Error('地图尚未保存，请重试')
    }
    await saveDistrictInfo(region, name, info, previous)
    if (previous === name) return
    const renamed = renameDistrict({ districts: drawing.districts, worlds }, region, previous, name)
    // 改名已在后端提交，更新自动保存基线，避免把改名当作删除后再新建。
    const next = { ...drawing, districts: renamed.districts }
    saved.current = next
    setStored(next)
    setDrawing(next)
    setWorlds(renamed.worlds)
  }

  async function storeWorld(key: string, index: number, world: World) {
    if (worlds[key]?.some((w, i) => i !== index && w.name === world.name)) {
      throw new Error('该航区已有同名世界，请更换名称')
    }
    await saveWorld({ ...worldRecord(key, world), previous_name: index < 0 ? null : worlds[key][index].name })
    setWorlds(prev => ({ ...prev, [key]: index < 0
      ? [...(prev[key] ?? []), world]
      : prev[key].map((w, i) => i === index ? world : w) }))
  }

  async function repositionWorld(regionId: string, owner: string, name: string, position: SpacePoint) {
    await moveWorld(regionId, owner, name, position)
    const key = `${regionId}/${owner}`
    setWorlds(prev => ({
      ...prev, [key]: prev[key].map(w => w.name === name ? { ...w, position } : w),
    }))
  }

  async function removeWorld(regionId: string, owner: string, name: string) {
    const key = `${regionId}/${owner}`
    if (name) await deleteWorld(regionId, owner, name)
    setWorlds(prev => ({ ...prev, [key]: prev[key].filter(w => w.name !== name) }))
  }

  return {
    ...drawing, setNations, setRegions, setDistricts, setRoutes, storeDistrict,
    worlds, updateRegion, removeRegion, storeWorld, repositionWorld, removeWorld, saveError, retrySave: save, dirty, saving,
  }
}
