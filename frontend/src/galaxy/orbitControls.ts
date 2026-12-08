/** OrbitControls 实例的模块级引用。
 *
 *  CameraController（Canvas 内部）要读它来插值相机，OrbitControls 的 ref 回调要写它；
 *  拆到单独模块是为了让两者都能访问同一个变量，而不必把整个画布组件塞在一起。 */
let controls: any = null

export function setOrbitControls(ref: any): void {
  controls = ref
}

export function getOrbitControls(): any {
  return controls
}
