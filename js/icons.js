// أيقونات خطية موحدة (24×24)

const PATHS = {
  oil: '<path d="M12 3s6 6.4 6 11a6 6 0 0 1-12 0c0-4.600 6-11 6-11Z"/><path d="M9.500 14.500a2.600 2.600 0 0 0 2.500 2.500"/>',
  fuel: '<path d="M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3 21h12M4 10h10"/><path d="M14 8h2a2 2 0 0 1 2 2v6a1.500 1.500 0 0 0 3 0V8l-3-3"/>',
  brake: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 6v.01M18 12h.01M12 18v.01M6 12h.01"/>',
  tire: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 3v5M12 16v5M3 12h5M16 12h5"/>',
  battery: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M7 7V4h3v3M14 7V4h3v3M6.500 13.500h4M14 13.500h4M16 11.500v4"/>',
  wrench: '<path d="M14.500 6.500a4.500 4.500 0 0 1 5.800-1.200l-3 3 .4 2 2 .4 3-3a4.500 4.500 0 0 1-6 5.600L9 21a2.100 2.100 0 0 1-3-3l7.700-7.700a4.500 4.500 0 0 1 .8-3.800Z" transform="translate(-1.500 0)"/>',
  shield: '<path d="M12 3 4.500 6v5.500c0 4.600 3.200 8 7.500 9.500 4.300-1.500 7.500-4.900 7.500-9.500V6L12 3Z"/><path d="m8.800 12 2.300 2.300 4.200-4.500"/>',
  clipboard: '<rect x="5" y="5" width="14" height="16" rx="2"/><path d="M9 5V3h6v2M9 11h6M9 15h4"/>',
  alert: '<path d="M12 3.500 2.500 20h19L12 3.500Z"/><path d="M12 10v4M12 17v.01"/>',
  wash: '<path d="M8 4s4 4.500 4 7.500a4 4 0 0 1-8 0C4 8.500 8 4 8 4ZM17 11s3 3.400 3 5.700a3 3 0 0 1-6 0c0-2.300 3-5.700 3-5.700ZM17 3v4M15 5h4"/>',
  tag: '<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9-9-9Z"/><path d="M8 8h.01"/>',
  parking: '<rect x="3.500" y="3.500" width="17" height="17" rx="4"/><path d="M9.500 17V7h3.500a3 3 0 0 1 0 6H9.500"/>',
  wallet: '<path d="M4 7a2 2 0 0 1 2-2h11v3M4 7v11a2 2 0 0 0 2 2h14V8H6a2 2 0 0 1-2-1Z"/><path d="M16 14h.01"/>',
  home: '<path d="M3 11 12 3.500 21 11M5.500 9.500V20h13V9.500M10 20v-5.500h4V20"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  gear: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2.200"/><circle cx="8" cy="17" r="2.200"/>',
  car: '<path d="M4 17v-5l2-5.500h12l2 5.500v5H4ZM4 12h16M7 17v2.500M17 17v2.500M7.500 14.500h.01M16.500 14.500h.01"/>',
  pin: '<path d="M12 21s7-6.100 7-11.500a7 7 0 0 0-14 0C5 14.900 12 21 12 21Z"/><circle cx="12" cy="9.500" r="2.500"/>',
  navigate: '<path d="M21 3 3 10.500l7.500 3 3 7.500L21 3Z"/>',
};

export function icon(name) {
  const span = document.createElement('span');
  span.className = 'svg-icon';
  span.setAttribute('aria-hidden', 'true');
  span.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${PATHS[name] || PATHS.tag}</svg>`;
  return span;
}
