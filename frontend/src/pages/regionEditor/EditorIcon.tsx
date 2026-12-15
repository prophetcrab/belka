import type { ComponentProps } from 'react'

const paths = {
  back: 'M10 5 3 12l7 7M3 12h18',
  nation: 'M5 21V4c5-5 9 5 15 0v11c-6 5-10-5-15 0',
  region: 'M12 2 21 7v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10',
  district: 'M4 5h6v6H4zM14 5h6v6h-6zM4 15h6v6H4zM14 15h6v6h-6z',
  route: 'M7 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0m0 0h10a3.5 3.5 0 0 1 0 7H7a3.5 3.5 0 0 0 0 7h10m4 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  world: 'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M4 12c-7 7 1 7 9 3s13-10 6-8',
  station: 'M10 2h4v20h-4ZM2 6h5v12H2ZM17 6h5v12h-5ZM2 12h20',
  layers: 'm12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5',
  label: 'M3 5h18M3 9V5m18 4V5M12 5v14m-4 0h8',
  undo: 'M9 5 3 11l6 6m-6-6h11c4 0 6 3 6 7v1',
  redo: 'm15 5 6 6-6 6m6-6H10c-4 0-6 3-6 7v1',
  fit: 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  focus: 'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 1v5m0 12v5M1 12h5m12 0h5',
  select: 'M4 3 20 11l-7 2-2 7zM14 14l6 6',
  edit: 'm4 15 12-12 5 5L9 20l-6 1zM13 6l5 5',
  snap: 'M4 4h5v11a3 3 0 0 0 6 0V4h5v11a8 8 0 0 1-16 0zM4 9h5m6 0h5',
  trash: 'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
  check: 'm4 12 5 5L20 6',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  close: 'M6 6l12 12M6 18 18 6',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
  left: 'm15 5-7 7 7 7',
  right: 'm9 5 7 7-7 7',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3c-1 .4-1 1-1 2m0 3v.15',
  panel: 'M3 4h18v16H3zM9 4v16',
  cut: 'M5 10V5l7-3 7 3v5M5 15v4l7 3 7-3v-4M2 12h20',
}

type IconName = keyof typeof paths

export function Icon({ name }: { name: IconName }) {
  return <svg className="ed-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>
}

export function IconButton({ icon, title, ...props }: ComponentProps<'button'> & { icon: IconName; title: string }) {
  return <button type="button" className="ed-icon-btn" aria-label={title} title={title} {...props}><Icon name={icon} /></button>
}
