import { useState } from 'react'
import { regionDistricts } from '../../api/map'
import { useResource } from '../../hooks/useResource'
import type { DistrictInfo } from '../../types/map'

export type SaveDistrict = (name: string, info: Partial<DistrictInfo>) => Promise<void>

export function useDistrictInfo(id: string, name: string, onSave: SaveDistrict) {
  const { data, error } = useResource(regionDistricts, id)
  const record = data?.find(d => d.name === name)
  const [title, setTitle] = useState(name)
  const [draft, setDraft] = useState<Partial<DistrictInfo>>({})
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const next = title.trim()
  const nameError = !next ? '请输入航区名称' : next.includes('/') ? '航区名称不能包含 /'
    : next !== name && data?.some(d => d.name === next) ? '该星区已有同名航区' : ''
  const values = {
    capital: record?.capital ?? '',
    inner_worlds: record?.inner_worlds ?? '',
    outer_worlds: record?.outer_worlds ?? '',
    inhabited_worlds: record?.inhabited_worlds ?? '',
    other_worlds: record?.other_worlds ?? '',
    population: record?.population ?? '',
    description: record?.description ?? '',
    ...draft,
  }

  function change(field: keyof DistrictInfo, value: string) {
    setSaveError('')
    setDraft(prev => ({ ...prev, [field]: value }))
  }

  async function save() {
    if (saving || !data || nameError) return
    setSaving(true)
    setSaveError('')
    try {
      await onSave(next, draft)
    } catch (e) {
      setSaveError((e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return {
    title, changeTitle: (value: string) => { setTitle(value); setSaveError('') },
    values, change, save, error, nameError, saveError, saving, loading: !data && !error,
  }
}
