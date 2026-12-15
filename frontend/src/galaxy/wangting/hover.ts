import { Vector3, Vector4 } from 'three'

/** 仅记录指针当前命中的航区，停留时间只用于延迟显示标牌。 */
export class DistrictHover {
  readonly target = new Vector3()
  // Fiber 会浅复制 uniform 包装对象。原地更新共享向量，确保材质同步收到触点和航区编号。
  readonly uniforms = { uHover: { value: new Vector4(0, 0, 0, -1) } }
  faceIndex = -1
  dwell = 0

  get index() {
    return this.uniforms.uHover.value.w
  }

  pointAt(index: number, faceIndex = -1) {
    if (index !== this.index) this.dwell = 0
    this.faceIndex = faceIndex
    this.uniforms.uHover.value.set(this.target.x, this.target.y, this.target.z, index)
  }
}
