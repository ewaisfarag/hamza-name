/* أيقونات SVG (بدل الإيموجي عشان تظهر على كل الأجهزة) */
window.ICONS = {
  home: '<path d="M4 11.5 12 4.5l8 7V20h-5.5v-5h-5v5H4z"/>',
  sound: '<path d="M4 9.5h3.5L13 5.5v13L7.5 14.5H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/>',
  listen: '<circle cx="9" cy="12" r="3.4"/><path d="M14.5 8.2a5.6 5.6 0 0 1 0 7.6"/><path d="M17.8 5.2a10 10 0 0 1 0 13.6"/>',
  letters: '<rect x="3" y="4" width="8.5" height="9.5" rx="2.5"/><rect x="12.5" y="10.5" width="8.5" height="9.5" rx="2.5"/>',
  pencil: '<path d="M4 20.5l4.2-1L19 8.7a2 2 0 0 0 0-2.8l-1-1a2 2 0 0 0-2.8 0L4.4 15.6z"/><path d="M14.5 6.5l3 3"/>',
  puzzle: '<path d="M4 5h5.2a2.2 2.2 0 1 1 4.4 0H19v5.4a2.2 2.2 0 1 0 0 4.4V20h-5.4a2.2 2.2 0 1 0-4.4 0H4v-5.4a2.2 2.2 0 1 0 0-4.4z"/>',
  palette: '<path d="M12 3.6a8.4 8.4 0 1 0 0 16.8c1.6 0 2-1 1.4-2-.7-1.2.2-2.5 1.6-2.5h1.8a3.7 3.7 0 0 0 3.7-3.7C20.5 7 16.7 3.6 12 3.6z"/><circle cx="8" cy="9.2" r="1.1"/><circle cx="12" cy="7.4" r="1.1"/><circle cx="15.6" cy="10" r="1.1"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M6 12a6 6 0 0 0 12 0"/><path d="M12 18.4V21"/>',
  trophy: '<path d="M8 4h8v4.4a4 4 0 0 1-8 0z"/><path d="M8 5H4.5v1.6A3.6 3.6 0 0 0 8 10.2"/><path d="M16 5h3.5v1.6A3.6 3.6 0 0 1 16 10.2"/><path d="M10.5 12.4h3v3h-3z"/><path d="M8 20h8"/>',
  eye: '<path d="M2.5 12S6 6.6 12 6.6 21.5 12 21.5 12 18 17.4 12 17.4 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  eraser: '<path d="M4.5 19.5l5-5 4.6 4.6-2 2H6.5z"/><path d="M10.5 12.5 17 6a2 2 0 0 1 2.8 0l1.2 1.2a2 2 0 0 1 0 2.8l-6.5 6.5z"/>',
  save: '<path d="M5 4h11l3 3v13H5z"/><path d="M8.5 4v5.5h6V4"/><rect x="8.5" y="13" width="7" height="5" rx="1"/>',
  family: '<circle cx="8" cy="7.5" r="2.6"/><circle cx="16" cy="7.5" r="2.6"/><circle cx="12" cy="15.5" r="2.1"/><path d="M3.4 19.5a4.6 4.6 0 0 1 9.2 0"/><path d="M11.4 19.5a4.6 4.6 0 0 1 9.2 0"/>',
  star: '<path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.2 6.1L12 16.9l-5.5 3 1.2-6.1L3.2 9.6l6.1-.8z"/>',
  sparkle: '<path d="M12 3.5l1.9 5.6 5.6 1.9-5.6 1.9L12 18.5l-1.9-5.6L4.5 11l5.6-1.9z"/>',
  replay: '<path d="M4.5 12a7.5 7.5 0 1 0 2.6-5.7"/><path d="M4.2 4.6v4.2h4.2"/>',
  back: '<path d="M14 5.5 7.5 12l6.5 6.5"/>',
  search: '<circle cx="11" cy="11" r="6.4"/><path d="M15.8 15.8 20.5 20.5"/>',
  check: '<path d="M4.5 12.5 9.5 17.5 19.5 6.5"/>',
  slow: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.2V12l3.2 2"/>',
  micstop: '<rect x="7" y="7" width="10" height="10" rx="2.5"/>'
};
window.svgIcon = function (name, cls) {
  var body = window.ICONS[name] || '';
  return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
};
window.MASCOT = '<svg class="mascot-svg" viewBox="0 0 64 64" aria-hidden="true">' +
  '<path d="M32 5l8.2 16.8 18.6 2.2-13.8 12.6 3.6 18.4L32 45.6 15.4 55l3.6-18.4L5.2 24l18.6-2.2z" fill="#ffd166" stroke="#ff8a3d" stroke-width="3" stroke-linejoin="round"/>' +
  '<circle cx="25" cy="29" r="3.1" fill="#3b2f1a"/><circle cx="39" cy="29" r="3.1" fill="#3b2f1a"/>' +
  '<path d="M24.5 37.5q7.5 6.5 15 0" stroke="#3b2f1a" stroke-width="3.2" fill="none" stroke-linecap="round"/></svg>';
