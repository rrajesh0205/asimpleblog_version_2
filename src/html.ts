/** Escape text for interpolation into HTML, as Django's template engine does. */
export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Format a timestamp the way Django renders a DateTimeField, e.g. "Feb. 25, 2025, 3:04 p.m.". */
export function formatTimestamp(d: Date): string {
  const months = [
    'Jan.', 'Feb.', 'March', 'April', 'May', 'June',
    'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.',
  ];
  let hours = d.getHours();
  const suffix = hours < 12 ? 'a.m.' : 'p.m.';
  hours = hours % 12;
  if (hours === 0) hours = 12;
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}, ${hours}:${minutes} ${suffix}`;
}
