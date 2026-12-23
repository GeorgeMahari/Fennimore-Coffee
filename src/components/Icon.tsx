const paths = {
  overview: 'M4 20V11M9 20V5M14 20v-9M19 20v-5',
  shop: 'M4 10v10h16V10M3 10l2-6h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0M10 20v-5h4v5',
  cup: 'M5 8h12v6a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5zM17 9h1.500a2.500 2.500 0 0 1 0 5H17M9 2.500v2M13 2.500v2',
  file: 'M12 16V5M7.500 9 12 4.500 16.500 9M4 15v5h16v-5',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.400 1.400M17.600 17.600 19 19M19 5l-1.400 1.400M6.400 17.600 5 19',
  moon: 'M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z',
  panel: 'M4 5h16v14H4zM9.500 5v14',
  calendar: 'M4 6h16v14H4zM4 10.500h16M8.500 3.500V8M15.500 3.500V8',
  tag: 'M4 4h8l8 8-8 8-8-8zM8.500 8.500h.01',
  filter: 'M4 6h16M7 12h10M10 18h4',
  down: 'm6 9 6 6 6-6',
  check: 'm5 12.500 4.500 4.500L19 7.500',
  close: 'M6 6l12 12M18 6 6 18',
  save: 'M12 4v11M7.500 11 12 15.500 16.500 11M5 20h14',
  image: 'M4 5h16v14H4zM4 16l4.500-4.500 3.500 3.500 3-3 5 4.500M15 9h.01',
  table: 'M4 5h16v14H4zM4 10h16M4 14.500h16M10 10v9',
  link: 'M10 14a4 4 0 0 0 5.700 0l3-3A4 4 0 0 0 13 5.300l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  back: 'M19 12H5M11 6l-6 6 6 6',
  up: 'M12 19V6M6 11.500 12 5.500l6 6',
  fall: 'M12 5v13M6 12.500l6 6 6-6',
  flat: 'M5 12h14',
  alert: 'M12 4 2.500 20h19zM12 10v4.500M12 17.200h.01',
  eye: 'M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12M12 9.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5',
  act: 'M13 3 5 13.500h6L10 21l8-10.500h-6z',
  lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3',
}
export type IconName = keyof typeof paths

export const Icon = ({ name, size = 20, className = '' }: { name: IconName; size?: number; className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`flex-none ${className}`}><path d={paths[name]} /></svg>
)
