const root = (import.meta.env?.VITE_ASSET_BASE_URL || import.meta.env?.BASE_URL || '/').replace(/\/+$/, '')

/** public 相对路径可部署到 CDN。完整 URL、data 和 blob 链接保持原样。 */
export function assetUrl(path: string): string {
  if (!path || /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(path)) return path
  return root + '/' + path.replace(/^\/+/, '')
}

export const badgeUrl = new URL('./astral-ranger.png', import.meta.url).href
export const royalModels = {
  planet: new URL('./models/belka.glb', import.meta.url).href,
  orbit: new URL('./models/crown-orbit.glb', import.meta.url).href,
  fortress: new URL('./models/sentemus.glb', import.meta.url).href,
}

const avatars: Record<string, string> = {
  erika: '/Character/StarRanger/erika_head.png',
  talyana: '/Character/StarRanger/taliana_head.png',
  karol: '/Character/StarRanger/Karol_head.png',
  eliza: '/Character/StarRanger/Eliza_Head.png',
  milisha: '/Character/FirmamentEagle/melissa_head.png',
  monica: '/Character/ImmortalWarrior/monica_head.png',
  elsia: '/Character/BlazingSun/aelsia_head.png',
  eclaire: '/Character/GloryLaurel/eclair_head.png',
  anna: '/Character/GloryLaurel/anna_head.png',
  gulei: '/Character/GloryLaurel/grey_head.png',
}

export function avatarPath(id: string): string | undefined {
  return avatars[id]
}
