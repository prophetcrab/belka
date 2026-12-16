import { Euler, MathUtils, Matrix4, type PerspectiveCamera, type Vector3 } from 'three'
import { wireframe, type DistrictSpace, type prepareSpace } from './districtSpace.ts'
import type { Point } from './mapGeometry.ts'

export const MIN_INTERIOR_ZOOM = .25
export type OrbitView = Point & { yaw: number; pitch: number; interior: number; zoom: number }
export type DistrictFrame = {
  width: number
  height: number
  originX: number
  originY: number
  progress: number
}
export type DistrictLens = ReturnType<typeof projectDistrict>['lens']

// 以航区到银心的方位为基准，略偏向旋臂，避免最亮的核球挡住中心视野。
export function districtOrientation(center: Vector3) {
  const angle = Math.atan2(-center.x, center.z) - .54
  return { yaw: Math.atan2(Math.sin(angle), Math.cos(angle)), pitch: .23, interior: 1 }
}

// 线框和星空共用视轴、焦距与画面中心。转场时只缩放线框，避免拉伸远景。
export function projectDistrict(space: DistrictSpace, model: ReturnType<typeof prepareSpace>,
  view: OrbitView, frame: DistrictFrame) {
  const { width, height, originX, originY, progress } = frame
  const fit = Math.max(1, Math.min(width * .44, (height - 68) * .47))
  const focal = fit * Math.max(1, view.zoom)
  const extent = focal * (.1 + .9 * progress)
  const zoom = Math.min(1, (view.zoom - MIN_INTERIOR_ZOOM) / (1 - MIN_INTERIOR_ZOOM))
  const interior = view.interior * progress * zoom
  const pitch = MathUtils.lerp(Math.PI / 2, view.pitch, progress)
  const rotation = new Matrix4().makeRotationFromEuler(new Euler(pitch, view.yaw * progress, 0))
  const x = MathUtils.lerp(originX, width * (.5 + view.x), progress)
  const y = MathUtils.lerp(originY, height * (.5 + view.y) + 18, progress)
  const { paths, scale, distance } = wireframe(space, model, rotation, extent, interior)
  return { paths, scale, lens: { model, rotation, distance, interior, width, height, focal, extent, x, y } }
}

// 线框使用世界到相机的旋转。区内共用边界内侧的视点，退到正交总览时，
// 星空仍从航区附近向外看，避免把观察点退到星系之外。
export function updateSkyCamera(camera: PerspectiveCamera, lens: DistrictLens) {
  const { model, rotation, distance, interior, width, height, focal, x, y } = lens
  const offset = MathUtils.lerp(2 * model.radius, distance, interior)
  camera.quaternion.setFromRotationMatrix(rotation).invert()
  camera.position.set(0, 0, offset).applyQuaternion(camera.quaternion).add(model.center)
  camera.fov = MathUtils.radToDeg(2 * Math.atan(height / (2 * focal)))
  camera.setViewOffset(width, height, width / 2 - x, height / 2 - y, width, height)
  camera.updateMatrixWorld()
}
