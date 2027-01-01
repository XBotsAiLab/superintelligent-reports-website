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
<meta property="og:image:width" content="1280"><meta property="og:image:height" content="720">
<link rel="canonical" href="${escapeHtml(canonical)}">
<style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:#0a1830;color:#fff;font:16px/1.55 Inter,Arial,sans-serif}
main{width:min(100%,680px);padding:clamp(24px,6vw,48px);border:1px solid #334b69;border-radius:20px;background:#10233f;box-shadow:0 20px 70px #0005}
.brand{color:#91a9c2;font-size:13px;font-weight:700;letter-spacing:.08em;text-transform:uppercase}h1{margin:24px 0 12px;font-size:clamp(28px,5vw,42px);line-height:1.12}p{color:#c6d1de;margin:0 0 28px}.open{display:inline-block;padding:13px 20px;border-radius:8px;background:#e8640f;color:white;text-decoration:none;font-weight:700}.open:hover{background:#ff7625}
</style></head><body>
<main><div class="brand">Superintelligent Reports</div><h1>${escapeHtml(report.title)}</h1>
<p>${escapeHtml(description)}</p><a class="open" href="${escapeHtml(target)}">Open this report</a></main>
</body></html>`;
  return new Response(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=3600',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
