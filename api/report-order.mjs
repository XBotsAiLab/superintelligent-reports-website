import settings from '../settings.js';

const recipients = [settings.email, settings.emailAlso].filter(Boolean);
const emailPattern = /^[^\s@<>(),;:]+@[^\s@<>(),;:]+\.[^\s@<>(),;:]+$/;
const uuidPattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

export async function POST(request) {
  const siteOrigin = new URL(settings.siteUrl).origin;
  const allowedOrigins = [siteOrigin, siteOrigin.replace('://www.', '://'), new URL(request.url).origin];
  if (!allowedOrigins.includes(request.headers.get('origin'))) {
    return Response.json({ error: 'invalid_origin' }, { status: 403 });
  }
  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    return Response.json({ error: 'invalid_format' }, { status: 415 });
  }

  const raw = await request.text();
  if (raw.length > 4096) {
    return Response.json({ error: 'request_too_large' }, { status: 413 });
  }
  let order;
  try {
    order = JSON.parse(raw);
  } catch {
    return Response.json({ error: 'invalid_order' }, { status: 400 });
  }

  const name = order?.name?.trim?.();
  const email = order?.email?.trim?.();
  const invoiceDetails = order?.invoiceDetails?.trim?.();
  const orderId = order?.orderId;
  const reference = String(order?.reference ?? '');
  const report = settings.reports.find(item => item.id === order?.reportId);
  if (!name || name.length > 120 || !email || email.length > 254 ||
      !emailPattern.test(email) || !invoiceDetails || invoiceDetails.length > 500 ||
      typeof orderId !== 'string' || !uuidPattern.test(orderId) || !/^[0-9]{6}$/.test(reference) || !report || report.payLink) {
    return Response.json({ error: 'invalid_order' }, { status: 400 });
  }

  const { RESEND_API_KEY, REPORT_ORDER_FROM } = process.env;
  if (!RESEND_API_KEY || !REPORT_ORDER_FROM) {
    return Response.json({ error: 'sender_unavailable' }, { status: 503 });
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': `report-order/${orderId}`
      },
      body: JSON.stringify({
        from: REPORT_ORDER_FROM,
        to: recipients,
        reply_to: email,
        subject: `New report order: ${report.title}`,
        text: [
          `Order number: ${reference}`,
          `Internal order ID: ${orderId}`,
          `Report: ${report.title}`,
          `Price listed: ${report.price}`,
          `Customer: ${name}`,
          `Email: ${email}`,
          `Country and company: ${invoiceDetails}`,
          '',
          'Payment has not been collected. Reply to the customer to arrange payment.'
        ].join('\n')
      }),
      signal: AbortSignal.timeout(10000)
    });
    if (response.ok && (await response.json()).id) {
      return Response.json({ accepted: true });
    }
    console.error('Report order email rejected', response.status);
  } catch {
    console.error('Report order email request failed');
  }
  return Response.json({ error: 'delivery_unconfirmed' }, { status: 502 });
}
