import { districtPlan } from './districtPlan'

self.onmessage = ({ data }: MessageEvent<{ outline: number[][]; count: number }>) => {
  self.postMessage(districtPlan(data.outline, data.count))
}
