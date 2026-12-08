import { useEffect, useState } from 'react'

import { FieldRow } from './shared'

function DistrictEditPopup({ districtName, regionId, onClose }: { districtName: string; regionId: string; onClose: () => void }) {
  const [hovered, setHovered] = useState(false)
  const [capital, setCapital] = useState('')
  const [innerWorlds, setInnerWorlds] = useState('')
  const [outerWorlds, setOuterWorlds] = useState('')
  const [inhabitedWorlds, setInhabitedWorlds] = useState('')
  const [otherWorlds, setOtherWorlds] = useState('')
  const [population, setPopulation] = useState('')
  const [description, setDescription] = useState('')
  const [importantWorlds, setImportantWorlds] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  // 保留已绘制的多边形顶点：本弹窗只编辑属性，保存时必须回传，否则会被覆盖为空
  const [vertices, setVertices] = useState<[number, number][]>([])

  useEffect(() => {
    setLoading(true)
    Promise.all([
      fetch(`/api/regions/${regionId}/districts`).then(r => r.json()),
      fetch(`/api/worlds?region=${regionId}`).then(r => r.json()),
    ]).then(([dj, wj]) => {
      if (dj.code === 200 && dj.data) {
        const d = (dj.data as any[]).find((d: any) => d.name === districtName)
        if (d) {
          setCapital(d.capital || '')
          setInnerWorlds(d.inner_worlds || '')
          setOuterWorlds(d.outer_worlds || '')
          setInhabitedWorlds(d.inhabited_worlds || '')
          setOtherWorlds(d.other_worlds || '')
          setPopulation(d.population || '')
          setDescription(d.description || '')
          setVertices(Array.isArray(d.vertices) ? d.vertices : [])
        }
      }
      if (wj.code === 200 && wj.data) {
        setImportantWorlds((wj.data as any[]).filter((w: any) =>
          (w.owner_name || w.district_name) === districtName
        ))
      }
    }).catch(() => {}).finally(() => setLoading(false))
  }, [districtName, regionId])

  const handleSave = () => {
    fetch(`/api/regions/${regionId}/districts`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: districtName,
        drawn: vertices.length > 0,
        vertices,
        capital,
        inner_worlds: innerWorlds,
        outer_worlds: outerWorlds,
        inhabited_worlds: inhabitedWorlds,
        other_worlds: otherWorlds,
        population,
        description,
      }),
    }).then(r => r.json()).then(j => {
      if (j.code === 200) onClose()
      else alert('保存失败: ' + j.message)
    }).catch(e => { alert('保存请求失败: ' + e.message) })
  }

  const inS: React.CSSProperties = {
    padding: '8px 12px', borderRadius: 6,
    border: '1px solid rgba(6,182,212,0.15)',
    background: 'rgba(0,0,0,0.25)',
    color: 'rgba(220,240,255,0.85)', fontSize: 14,
    outline: 'none', width: '100%', boxSizing: 'border-box',
    letterSpacing: '0.03em',
    transition: 'border-color 0.2s',
  }

  return (
    <div style={{
      position: 'absolute', inset: 0, zIndex: 50,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'rgba(0,0,0,0.5)',
    }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ perspective: '900px' }}>
        <div style={{ transformStyle: 'preserve-3d' }}>
          <div style={{
            position: 'absolute', inset: -6, borderRadius: 18,
            background: hovered ? 'rgba(6,182,212,0.22)' : 'rgba(6,182,212,0.1)',
            filter: 'blur(12px)', pointerEvents: 'none', transition: 'background 0.4s ease',
          }} />
          <div
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            style={{
              width: 560, borderRadius: 16, position: 'relative',
              border: hovered ? '1px solid rgba(6,182,212,0.5)' : '1px solid rgba(6,182,212,0.25)',
              background: hovered ? 'rgba(0,25,38,0.35)' : 'rgba(0,20,30,0.25)',
              backdropFilter: 'blur(8px)',
              boxShadow: hovered
                ? '0 0 80px -20px rgba(6,182,212,0.35), 0 20px 60px -20px rgba(0,0,0,0.6), inset 0 1px 0 rgba(6,182,212,0.2)'
                : '0 0 60px -20px rgba(6,182,212,0.2), 0 20px 60px -20px rgba(0,0,0,0.6), inset 0 1px 0 rgba(6,182,212,0.12)',
              transition: 'all 0.4s ease',
            }}>
            <div style={{
              position: 'absolute', top: 0, left: '8%', right: '8%', height: 1, zIndex: 5,
              background: 'linear-gradient(90deg, transparent, rgba(6,182,212,0.4), transparent)', pointerEvents: 'none',
            }} />
            <div style={{
              position: 'absolute', inset: 4, borderRadius: 13, pointerEvents: 'none', zIndex: 4,
              border: '1.5px solid rgba(6,182,212,0.8)',
              boxShadow: '0 0 20px -4px rgba(6,182,212,0.6), 0 0 40px -10px rgba(6,182,212,0.3), inset 0 0 24px -10px rgba(6,182,212,0.4)',
            }} />
            <div style={{
              position: 'absolute', inset: 8, borderRadius: 11, pointerEvents: 'none', zIndex: 4,
              border: '1px solid rgba(6,182,212,0.45)',
              boxShadow: '0 0 10px -2px rgba(6,182,212,0.3)',
            }} />
            <div style={{
              position: 'relative', zIndex: 3, margin: 10, borderRadius: 10,
              background: 'rgba(0,20,28,0.75)',
              border: '1px solid rgba(6,182,212,0.2)',
              boxShadow: 'inset 0 0 50px -25px rgba(6,182,212,0.1)',
              padding: 24, display: 'flex', flexDirection: 'column', gap: 18,
              maxHeight: '80vh', overflow: 'auto',
            }}>
              {/* 标题栏 */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 4 }}>
                <div style={{ fontSize: 20, color: 'rgba(6, 182, 212, 0.88)', letterSpacing: '0.1em', fontWeight: 600 }}>编辑航区</div>
                <span style={{ fontSize: 14, color: 'rgba(200, 220, 240, 0.66)', letterSpacing: '0.04em' }}>— {districtName}</span>
                <div style={{ flex: 1 }} />
                <button onClick={onClose} style={{
                  padding: '8px 18px', borderRadius: 6, cursor: 'pointer',
                  border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.04)',
                  color: 'rgba(255, 255, 255, 0.66)', fontSize: 14,
                }}>取消</button>
                <button onClick={handleSave} style={{
                  padding: '8px 24px', borderRadius: 6, cursor: 'pointer',
                  border: '1px solid rgba(6,182,212,0.3)', background: 'rgba(6,182,212,0.12)',
                  color: 'rgba(6,182,212,0.8)', fontSize: 14, fontWeight: 500,
                }}>保存</button>
              </div>

              {loading ? (
                <div style={{ minHeight: 240, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'rgba(6, 182, 212, 0.55)', fontSize: 14 }}>
                  加载中...
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {/* 基本信息卡片 */}
                  <div style={{
                    padding: 16, borderRadius: 10,
                    border: '1px solid rgba(6,182,212,0.15)',
                    background: 'rgba(6,182,212,0.04)',
                    display: 'flex', flexDirection: 'column', gap: 14,
                  }}>
                    <div style={{
                      fontSize: 14, fontWeight: 600, letterSpacing: '0.08em',
                      color: 'rgba(6, 182, 212, 0.76)',
                      paddingBottom: 8,
                      borderBottom: '1px solid rgba(6,182,212,0.1)',
                    }}>基本信息</div>

                    <FieldRow label="航区首府">
                      <input value={capital} onChange={e => setCapital(e.target.value)}
                        placeholder="首府名称" style={inS}
                        onFocus={e => e.currentTarget.style.borderColor = 'rgba(6,182,212,0.5)'}
                        onBlur={e => e.currentTarget.style.borderColor = 'rgba(6,182,212,0.15)'}
                      />
                    </FieldRow>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                      <FieldRow label="内域世界">
                        <input value={innerWorlds} onChange={e => setInnerWorlds(e.target.value)}
                          placeholder="例如：60,000" style={inS}
                          onFocus={e => e.currentTarget.style.borderColor = 'rgba(6,182,212,0.5)'}
                          onBlur={e => e.currentTarget.style.borderColor = 'rgba(6,182,212,0.15)'}
                        />
                      </FieldRow>
                      <FieldRow label="外域世界">
                        <input value={outerWorlds} onChange={e => setOuterWorlds(e.target.value)}
                          placeholder="例如：500,000" style={inS}
                          onFocus={e => e.currentTarget.style.borderColor = 'rgba(6,182,212,0.5)'}
                          onBlur={e => e.currentTarget.style.borderColor = 'rgba(6,182,212,0.15)'}
                        />
                      </FieldRow>
                      <FieldRow label="有人世界">
                        <input value={inhabitedWorlds} onChange={e => setInhabitedWorlds(e.target.value)}
                          placeholder="例如：2 亿" style={inS}
                          onFocus={e => e.currentTarget.style.borderColor = 'rgba(6,182,212,0.5)'}
                          onBlur={e => e.currentTarget.style.borderColor = 'rgba(6,182,212,0.15)'}
                        />
                      </FieldRow>
                      <FieldRow label="其他世界">
                        <input value={otherWorlds} onChange={e => setOtherWorlds(e.target.value)}
                          placeholder="例如：10,000" style={inS}
                          onFocus={e => e.currentTarget.style.borderColor = 'rgba(6,182,212,0.5)'}
                          onBlur={e => e.currentTarget.style.borderColor = 'rgba(6,182,212,0.15)'}
                        />
                      </FieldRow>
                    </div>

                    <FieldRow label="航区人口">
                      <input value={population} onChange={e => setPopulation(e.target.value)}
                        placeholder="例如：~9×10¹⁵（9,000 万亿）" style={inS}
                        onFocus={e => e.currentTarget.style.borderColor = 'rgba(6,182,212,0.5)'}
                        onBlur={e => e.currentTarget.style.borderColor = 'rgba(6,182,212,0.15)'}
                      />
                    </FieldRow>
                  </div>

                  {/* 航区介绍卡片 */}
                  <div style={{
                    padding: 16, borderRadius: 10,
                    border: '1px solid rgba(6,182,212,0.15)',
                    background: 'rgba(6,182,212,0.04)',
                    display: 'flex', flexDirection: 'column', gap: 10,
                  }}>
                    <div style={{
                      fontSize: 14, fontWeight: 600, letterSpacing: '0.08em',
                      color: 'rgba(6, 182, 212, 0.76)',
                      paddingBottom: 8,
                      borderBottom: '1px solid rgba(6,182,212,0.1)',
                    }}>航区介绍</div>
                    <textarea
                      value={description}
                      onChange={e => setDescription(e.target.value)}
                      placeholder="在这里输入航区的介绍文字..."
                      style={{
                        ...inS, height: 160, resize: 'vertical',
                        fontFamily: 'inherit', lineHeight: 1.6,
                      }}
                      onFocus={e => e.currentTarget.style.borderColor = 'rgba(6,182,212,0.5)'}
                      onBlur={e => e.currentTarget.style.borderColor = 'rgba(6,182,212,0.15)'}
                    />
                  </div>

                  {/* 重要世界卡片 */}
                  <div style={{
                    padding: 16, borderRadius: 10,
                    border: '1px solid rgba(6,182,212,0.15)',
                    background: 'rgba(6,182,212,0.04)',
                    display: 'flex', flexDirection: 'column', gap: 10,
                  }}>
                    <div style={{
                      fontSize: 14, fontWeight: 600, letterSpacing: '0.08em',
                      color: 'rgba(6, 182, 212, 0.76)',
                      paddingBottom: 8,
                      borderBottom: '1px solid rgba(6,182,212,0.1)',
                      display: 'flex', alignItems: 'center', gap: 8,
                    }}>
                      重要世界
                      <span style={{ fontSize: 11, fontWeight: 400, color: 'rgba(6, 182, 212, 0.55)' }}>
                        {importantWorlds.length} 个
                      </span>
                    </div>

                    {importantWorlds.length === 0 ? (
                      <div style={{
                        padding: '20px 0', textAlign: 'center',
                        color: 'rgba(6, 182, 212, 0.55)', fontSize: 13, letterSpacing: '0.04em',
                      }}>暂无世界，请在编辑器中添加</div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {importantWorlds.map((w: any, i: number) => {
                          const starCount = w.stars?.length || 1
                          const planetCount = w.planets?.length || 0
                          const primaryStar = w.stars?.[0] || { name: '', type: '?', color: '#ffcc44' }
                          return (
                            <div key={i} style={{
                              padding: '10px 14px', borderRadius: 8,
                              border: '1px solid rgba(6,182,212,0.1)',
                              background: 'rgba(6,182,212,0.02)',
                              display: 'flex', alignItems: 'center', gap: 10,
                            }}>
                              <span style={{
                                width: 10, height: 10, borderRadius: '50%', flexShrink: 0,
                                background: primaryStar.color || '#ffcc44',
                                boxShadow: `0 0 8px ${primaryStar.color || '#ffcc44'}60`,
                              }} />
                              <span style={{
                                fontSize: 14, fontWeight: 500, letterSpacing: '0.04em',
                                color: 'rgba(220,240,255,0.8)',
                              }}>{w.name || '(未命名)'}</span>
                              <span style={{
                                fontSize: 10, padding: '2px 6px', borderRadius: 3,
                                background: 'rgba(6,182,212,0.08)',
                                color: 'rgba(6, 182, 212, 0.66)', letterSpacing: '0.06em',
                              }}>{primaryStar.type}型{starCount > 1 ? ` +${starCount - 1}` : ''}</span>
                              {planetCount > 0 && (
                                <span style={{ fontSize: 11, letterSpacing: '0.04em', color: 'rgba(200, 220, 240, 0.66)' }}>
                                  {planetCount} 颗行星
                                </span>
                              )}
                              {w.affiliation && (
                                <span style={{ fontSize: 11, marginLeft: 'auto', color: 'rgba(200, 220, 240, 0.55)', letterSpacing: '0.04em' }}>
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
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default DistrictEditPopup
