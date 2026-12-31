import settings from '../settings.js';

const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

export async function GET(request) {
  const id = new URL(request.url).searchParams.get('id');
  const report = settings.reports.find(item => item.id === id);
  if (!report) return new Response('Report not found', { status: 404 });

  const base = 'https://superintelligentreports.com';
  const canonical = `${base}/share/${encodeURIComponent(report.id)}`;
  const target = `${base}/#report-${encodeURIComponent(report.id)}`;
  const image = `${base}/img/${encodeURIComponent(report.id)}/share.jpg`;
  const title = `${report.title} | Superintelligent Reports`;
  const description = report.about;
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Superintelligent Reports">
<meta property="og:title" content="${escapeHtml(title)}"><meta property="og:description" content="${escapeHtml(description)}">
<meta property="og:url" content="${escapeHtml(canonical)}"><meta property="og:image" content="${escapeHtml(image)}">
<meta property="og:image:alt" content="${escapeHtml(report.title)} cover">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escapeHtml(title)}">
<meta name="twitter:description" content="${escapeHtml(description)}"><meta name="twitter:image" content="${escapeHtml(image)}">
<link rel="canonical" href="${escapeHtml(canonical)}"></head><body>
<p>Opening ${escapeHtml(report.title)}…</p><p><a href="${escapeHtml(target)}">Open this report on Superintelligent Reports</a></p>
<script>location.replace(${JSON.stringify(target)})</script></body></html>`;
  return new Response(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=3600',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
