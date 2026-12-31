import settings from '../settings.js';

const recipients = [settings.email, settings.emailAlso].filter(Boolean);
const emailPattern = /^[^\s@<>(),;:]+@[^\s@<>(),;:]+\.[^\s@<>(),;:]+$/;

export async function POST(request) {
  if (!['https://superintelligentreports.com', 'https://www.superintelligentreports.com'].includes(request.headers.get('origin'))) {
    return Response.json({ error: 'invalid_origin' }, { status: 403 });
  }
  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    return Response.json({ error: 'invalid_format' }, { status: 415 });
  }

  let body;
  try { body = await request.json(); } catch { return Response.json({ error: 'invalid_json' }, { status: 400 }); }
  const id = Number(body?.id);
  const name = String(body?.name ?? '').trim();
  const email = String(body?.email ?? '').trim();
  const topic = String(body?.topic ?? '').trim();
  const type = String(body?.type ?? '').trim();
  const neededWithin = String(body?.neededWithin ?? '').trim();
  const company = String(body?.company ?? '').trim();
  const reference = String(body?.reference ?? '');
  if (!/^[0-9]{6}$/.test(reference) || !Number.isSafeInteger(id) || id < 1 || body?.kind !== 'request' ||
      !name || name.length > 120 || !emailPattern.test(email) || email.length > 254 ||
      !topic || topic.length > 8000 || type.length > 100 || neededWithin.length > 80 || company.length > 500) {
    return Response.json({ error: 'invalid_request' }, { status: 400 });
  }

  const { RESEND_API_KEY, REPORT_ORDER_FROM } = process.env;
  if (!RESEND_API_KEY || !REPORT_ORDER_FROM) return Response.json({ error: 'sender_unavailable' }, { status: 503 });

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': `special-report-request/${id}`
      },
      body: JSON.stringify({
        from: REPORT_ORDER_FROM,
        to: recipients,
        reply_to: email,
        subject: `New special report request ${reference}: ${topic.slice(0, 100)}`,
        text: [
          `Order number: ${reference}`,
          `Internal request ID: ${id}`,
          `Topic: ${topic}`,
          `Type: ${type || 'Not specified'}`,
          `Needed within: ${neededWithin || 'Not specified'}`,
          `Name: ${name}`,
          `Email: ${email}`,
          `Company: ${company || 'Not provided'}`
        ].join('\n')
      }),
      signal: AbortSignal.timeout(10000)
    });
    if (response.ok && (await response.json()).id) return Response.json({ accepted: true });
    console.error('Special report request email rejected', response.status);
  } catch {
    console.error('Special report request email failed');
  }
  return Response.json({ error: 'delivery_unconfirmed' }, { status: 502 });
}
