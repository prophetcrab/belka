import { useState } from 'react'
import { regionDistricts, saveDistrictInfo } from '../../api/map'
import { useResource } from '../../hooks/useResource'
import type { DistrictInfo } from '../../types/map'

export function useDistrictInfo(id: string, name: string, onClose: () => void) {
  const { data, error } = useResource(regionDistricts, id)
  const record = data?.find(d => d.name === name)
  const [draft, setDraft] = useState<Partial<DistrictInfo>>({})
  const [saving, setSaving] = useState(false)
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
    setDraft(prev => ({ ...prev, [field]: value }))
  }

  async function save() {
    setSaving(true)
    try {
      await saveDistrictInfo(id, name, values)
      onClose()
    } catch (e) {
      alert('保存失败：' + (e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return { values, change, save, error, saving, loading: !data && !error }
}
