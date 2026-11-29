// Path aset lokal harus mengikuti base path saat di-deploy ke subfolder
// (mis. GitHub Pages `/votera/`), sementara URL eksternal dibiarkan apa adanya.
const BASE = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');

export function assetUrl(path) {
  if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//')) return path;
  if (!BASE || path.startsWith(`${BASE}/`)) return path;
  return `${BASE}${path}`;
}
