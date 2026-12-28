import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** 24px line icons, drawn here so the app needs no icon package. */
const PATHS = {
  home: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',
  festival: 'M12 3c3 3 3 6 0 8-3-2-3-5 0-8zM5 13h14c0 4-3 6-7 6s-7-2-7-6zM8 21h8',
  ticket: 'M4 6h16v4a2 2 0 000 4v4H4v-4a2 2 0 000-4zM14 7v2M14 11v2M14 15v2',
  lotus: 'M12 5c3 3 3 8 0 12-3-4-3-9 0-12zM12 17c-5 1-9-2-9-8 4 0 8 3 9 8zM12 17c5 1 9-2 9-8-4 0-8 3-9 8zM5 20h14',
  temple: 'M4 21h16M6 21v-5h12v5M7 16l1-4h8l1 4M9 12l1-4h4l1 4M10 8c0-3 1-4 2-5 1 1 2 2 2 5M10 21v-3h4v3',
  calendar: 'M4 6h16v15H4zM4 10h16M8 3v5M16 3v5',
  clock: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3.5 2',
  sunrise: 'M3 18h18M6 18a6 6 0 0112 0M12 4v4M9.500 6.500L12 4l2.500 2.500M4.500 12l1.500 1M19.500 12L18 13',
  sun: 'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
  moon: 'M20 14.500A8 8 0 019.500 4a8 8 0 1010.500 10.500z',
  users: 'M9 11a3.500 3.500 0 100-7 3.500 3.500 0 000 7zM2.500 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 4.500a3.500 3.500 0 010 6.500M17.500 14.500c2.500.5 4 2.500 4 5.500',
  user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4.500 3.500-7 8-7s8 2.500 8 7',
  phone: 'M5 3h4l2 5-2.500 1.500a11 11 0 006 6L16 13l5 2v4a2 2 0 01-2 2A16 16 0 013 5a2 2 0 012-2z',
  pin: 'M12 21s7-6 7-12a7 7 0 10-14 0c0 6 7 12 7 12zM12 11.500a2.500 2.500 0 100-5 2.500 2.500 0 000 5z',
  search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM16.500 16.500L21 21',
  check: 'M4 12.500l5.500 5.500L20 6.500',
  cross: 'M6 6l12 12M18 6L6 18',
  alert: 'M12 3L2 20h20zM12 10v4M12 17v.5',
  bell: 'M6 17v-6a6 6 0 0112 0v6l2 2H4zM10 21h4',
  plus: 'M12 5v14M5 12h14',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13.500 6.500l4 4',
  download: 'M12 3v12M7 11l5 5 5-5M4 20h16',
  print: 'M7 9V3h10v6M7 17H4V9h16v8h-3M7 14h10v7H7z',
  share: 'M18 8a3 3 0 100-6 3 3 0 000 6zM6 15a3 3 0 100-6 3 3 0 000 6zM18 22a3 3 0 100-6 3 3 0 000 6zM8.500 10.500l7-4M8.500 13.500l7 4',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  back: 'M19 12H5M11 6l-6 6 6 6',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  list: 'M8 6h13M8 12h13M8 18h13M3.500 6h.5M3.500 12h.5M3.500 18h.5',
  megaphone: 'M3 10v4h4l9 5V5L7 10zM19 9a4 4 0 010 6M7 14l1.500 6h3L10 15',
  history: 'M3 12a9 9 0 103-6.700L3 8M3 3v5h5M12 7v5l4 2',
  gear: 'M12 9a3 3 0 100 6 3 3 0 000-6zM12 2v3M12 19v3M4.900 4.900L7 7M17 17l2.100 2.100M2 12h3M19 12h3M4.900 19.100L7 17M17 7l2.100-2.100',
  globe: 'M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c3 3 3 15 0 18-3-3-3-15 0-18z',
  logout: 'M10 4H4v16h6M15 8l4 4-4 4M9 12h10',
  gate: 'M4 21V7l8-4 8 4v14M2 21h20M9 21v-9h6v9',
  qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2M14 20h2M20 18v2h-2',
  menu: 'M4 7h16M4 12h16M4 17h16',
  chevron: 'M14 6l-6 6 6 6',
  down: 'M6 9l6 6 6-6',
  sort: 'M8 9l4-4 4 4M8 15l4 4 4-4',
} as const;
export type IconName = keyof typeof PATHS;

@Component({
  selector: 'app-icon', changeDetection: ChangeDetectionStrategy.OnPush, host: { 'aria-hidden': 'true' },
  template: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path [attr.d]="d()"/></svg>`,
  styles: `:host{display:inline-flex;flex:none;width:var(--icon,1.25em);height:var(--icon,1.25em)} svg{width:100%;height:100%}`,
})
export class Icon { name = input.required<IconName>(); d = computed(() => PATHS[this.name()]); }
