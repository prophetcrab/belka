import { STAR_LABELS } from '../../../data/worldOptions'
import EditorDialog from '../EditorDialog'
import type { World } from '../../../types/map'
import { useDistrictInfo } from '../useDistrictInfo'
import { FieldRow } from './shared'

type Props = {
  districtName: string
  regionId: string
  importantWorlds: World[]
  onClose: () => void
}

function DistrictEditPopup({ districtName, regionId, importantWorlds, onClose }: Props) {
  const { values, change, save, loading, error, saving } = useDistrictInfo(regionId, districtName, onClose)

  return (
    <EditorDialog onClose={onClose}>
      {/* 标题栏 */}
      <div className="ed-dialog-header">
        <div className="ed-dialog-title">编辑航区</div>
        <span className="ed-subtitle">— {districtName}</span>
        <div className="ed-grow" />
        <button onClick={onClose} className="ed-cancel">取消</button>
        <button onClick={save} disabled={loading || !!error || saving} className="ed-save">保存</button>
      </div>

      {error ? <div role="alert">航区资料加载失败</div> : loading ? (
        <div className="ed-loading">
          加载中...
        </div>
      ) : (
        <div className="ed-district-content">
          {/* 基本信息卡片 */}
          <div className="ed-district-card">
            <div className="ed-district-heading">基本信息</div>

            <FieldRow label="航区首府">
              <input value={values.capital} onChange={e => change('capital', e.target.value)}
                placeholder="首府名称" className="district-input"
              />
            </FieldRow>

            <div className="ed-fields-grid">
              <FieldRow label="内域世界">
                <input value={values.inner_worlds} onChange={e => change('inner_worlds', e.target.value)}
                  placeholder="例如：60,000" className="district-input"
                />
              </FieldRow>
              <FieldRow label="外域世界">
                <input value={values.outer_worlds} onChange={e => change('outer_worlds', e.target.value)}
                  placeholder="例如：500,000" className="district-input"
                />
              </FieldRow>
              <FieldRow label="有人世界">
                <input value={values.inhabited_worlds} onChange={e => change('inhabited_worlds', e.target.value)}
                  placeholder="例如：2 亿" className="district-input"
                />
              </FieldRow>
              <FieldRow label="其他世界">
                <input value={values.other_worlds} onChange={e => change('other_worlds', e.target.value)}
                  placeholder="例如：10,000" className="district-input"
                />
              </FieldRow>
            </div>

            <FieldRow label="航区人口">
              <input value={values.population} onChange={e => change('population', e.target.value)}
                placeholder="例如：~9×10¹⁵（9,000 万亿）" className="district-input"
              />
            </FieldRow>
          </div>

          {/* 航区介绍卡片 */}
          <div className="ed-district-section">
            <div className="ed-district-heading">航区介绍</div>
            <textarea
              value={values.description}
              onChange={e => change('description', e.target.value)}
              placeholder="在这里输入航区的介绍文字..."
              className="district-input"
            />
          </div>

          {/* 重点恒星系卡片 */}
          <div className="ed-district-section">
            <div className="ed-worlds-heading">
              重点恒星系
              <span className="ed-world-count">
                {importantWorlds.length} 个
              </span>
            </div>

            {importantWorlds.length === 0 ? (
              <div className="ed-worlds-empty">暂无重点恒星系，选中航区后点击「进入航区」添加</div>
            ) : (
              <div className="ed-stack">
                {importantWorlds.map((w, i) => {
                  const starCount = w.stars?.length || 1
                  const planetCount = w.planets?.length || 0
                  const primaryStar = w.stars?.[0] || { name: '', type: '?', color: '#ffcc44' }
                  return (
                    <div key={i} className="ed-world-row">
                      <span className="ed-world-dot" style={{ background: primaryStar.color || '#ffcc44', boxShadow: `0 0 8px ${primaryStar.color || '#ffcc44'}60` }} />
                      <span className="ed-world-label">{w.name || '(未命名)'}</span>
                      <span className="ed-star-type">{STAR_LABELS[primaryStar.type] ?? primaryStar.type}{starCount > 1 ? ` +${starCount - 1}` : ''}</span>
                      {planetCount > 0 && (
                        <span className="ed-planet-total">
                          {planetCount} 颗行星
                        </span>
                      )}
                      {w.affiliation && (
                        <span className="ed-world-owner">
                          {w.affiliation}
                        </span>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </EditorDialog>
  )
}

export default DistrictEditPopup
