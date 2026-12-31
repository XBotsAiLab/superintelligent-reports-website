import settings from '../settings.js';

const recipients = [settings.email, settings.emailAlso].filter(Boolean);
const uuidPattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const tokenPattern = /^[0-9a-f-]{60,100}$/i;
const safe = (value, max = 500) => String(value ?? '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, max);

export async function POST(request) {
  if (!request.headers.get('content-type')?.startsWith('application/json')) return Response.json({ error: 'invalid_format' }, { status: 415 });
  let body;
  try { body = await request.json(); } catch { return Response.json({ error: 'invalid_json' }, { status: 400 }); }
  const orderId = String(body?.orderId ?? '');
  const callbackToken = String(body?.callbackToken ?? '');
  const stage = safe(body?.stage, 80);
  const failureReason = safe(body?.failureReason, 500);
  if (!uuidPattern.test(orderId) || !tokenPattern.test(callbackToken) || !stage || !failureReason) return Response.json({ error: 'invalid_alert' }, { status: 400 });

  const contextResponse = await fetch(`${settings.supabaseUrl}/functions/v1/report-orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: settings.supabaseKey, Authorization: `Bearer ${callbackToken}` },
    body: JSON.stringify({ action: 'failure_context', orderId, callbackToken }),
    signal: AbortSignal.timeout(10000)
  });
  if (!contextResponse.ok) return Response.json({ error: 'invalid_callback' }, { status: 401 });
  const context = await contextResponse.json();
  const { RESEND_API_KEY, REPORT_ORDER_FROM } = process.env;
  if (!RESEND_API_KEY || !REPORT_ORDER_FROM) return Response.json({ error: 'sender_unavailable' }, { status: 503 });

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': `automation-failure/${orderId}/${stage}` },
    body: JSON.stringify({
      from: REPORT_ORDER_FROM,
      to: recipients,
      subject: `Claude report run stopped: order ${context.orderNumber}`,
      text: [
        `Order number: ${context.orderNumber}`,
        `Report: ${context.productTitle}`,
        `Customer: ${context.customerName} (${context.customerEmail})`,
        `Stopped at: ${stage}`,
        `Reason: ${failureReason}`,
        context.sessionUrl ? `Claude session: ${context.sessionUrl}` : 'Claude session: no session was created.',
        '',
        'Open the Supabase report_orders row using the order number to resume or retry this job.'
      ].join('\n')
    }),
    signal: AbortSignal.timeout(10000)
  });
  if (response.ok && (await response.json()).id) return Response.json({ accepted: true });
  return Response.json({ error: 'delivery_unconfirmed' }, { status: 502 });
}
