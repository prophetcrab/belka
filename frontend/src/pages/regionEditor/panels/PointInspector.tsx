import { Icon, IconButton } from '../EditorIcon'
import type { VertexEditor } from '../useVertexEditor'
import { LIMIT, mapPoint } from '../geometry'

export default function PointInspector({ points }: { points: VertexEditor }) {
  const { index, vertices, select, move, remove } = points
  const point = index !== null ? vertices[index] : null
  if (!vertices.length) return <p>点击星图放置第一个点</p>
  return <>
    <div className="ed-point-picker">
      <IconButton icon="left" title="上一个点" disabled={index === 0}
        onClick={() => select(index === null ? vertices.length - 1 : index - 1)} />
      <select aria-label="选择顶点" value={index ?? ''} onChange={e => select(Number(e.target.value))}>
        <option disabled value="">选择顶点 · 共 {vertices.length} 个</option>
        {vertices.map(([x, z], i) =>
          <option key={i} value={i}>#{i + 1}　{x.toFixed(2)} , {z.toFixed(2)}</option>)}
      </select>
      <IconButton icon="right" title="下一个点" disabled={index === vertices.length - 1}
        onClick={() => select(index === null ? 0 : index + 1)} />
    </div>
    {point && index !== null &&
      <form className="ed-point-values" key={index + '/' + point.join(',')} onSubmit={event => {
        event.preventDefault()
        const values = new FormData(event.currentTarget)
        move(index, mapPoint(Number(values.get('X')), Number(values.get('Z'))))
      }}>
        {['X', 'Z'].map((axis, i) => <label key={axis}>{axis}
          <input type="number" required name={axis} min={-LIMIT} max={LIMIT} step="0.01"
            defaultValue={point[i].toFixed(2)} />
        </label>)}
        <button title="应用坐标" aria-label="应用坐标" className="ed-icon-btn ed-apply" type="submit">
          <Icon name="check" />
        </button>
        <IconButton icon="trash" title="删除顶点" data-danger onClick={remove} />
      </form>}
  </>
}
