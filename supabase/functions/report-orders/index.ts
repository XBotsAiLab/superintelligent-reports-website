import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': 'https://superintelligentreports.com',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Vary': 'Origin',
};
const PROJECT_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
const ROUTINE_ID = Deno.env.get('CLAUDE_ROUTINE_ID') ?? 'trig_01V7cmwn4bDtF2duoXos8hSL';
const ROUTINE_TOKEN = Deno.env.get('CLAUDE_ROUTINE_TOKEN')!;
const CALLBACK_URL = `${PROJECT_URL}/functions/v1/report-orders`;
const admin = createClient(PROJECT_URL, SERVICE_KEY, { auth: { persistSession: false } });
const products: Record<string, { title: string; about: string; price: string }> = {
  'fiber-2026': { title: 'Fiber optics R&D intelligence report, 2026 to 2031', about: 'Who is winning in fiber, what they are patenting, what fiber costs and where new capacity is being built.', price: '$490' },
  'ai-business-2027': { title: 'How to become a millionaire in 2027 with AI: the one-person business report', about: 'How to start and grow a one-person business from home with AI tools, the real odds, costs by country and beginner examples. No income is promised.', price: '$25' },
};

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: cors });
const hash = async (value: string) => {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return [...new Uint8Array(bytes)].map(x => x.toString(16).padStart(2, '0')).join('');
};
const token = () => `${crypto.randomUUID()}${crypto.randomUUID().replaceAll('-', '')}`;

async function fire(order: any, callbackToken: string, reviewerNotes = '') {
  const payload = {
    orderId: order.id,
    orderNumber: order.public_order_number,
    kind: order.order_kind,
    product: { id: order.report_id, title: order.product_title, price: order.product_price, summary: order.product_summary },
    brief: order.customer_prompt || '',
    reviewerNotes,
    revision: order.revision_count,
    callbackUrl: CALLBACK_URL,
    callbackToken,
  };
  const response = await fetch(`https://api.anthropic.com/v1/claude_code/routines/${ROUTINE_ID}/fire`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${ROUTINE_TOKEN}`,
      'anthropic-beta': 'experimental-cc-routine-2026-04-01',
      'anthropic-version': '2023-06-01',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ text: JSON.stringify(payload) }),
  });
  if (!response.ok) throw new Error(`Claude routine rejected the job (HTTP ${response.status}${response.headers.get('retry-after') ? `; retry after ${response.headers.get('retry-after')}s` : ''})`);
  return await response.json();
}

async function notifyFailure(id: string, callbackToken: string, stage: string, failureReason: string) {
  try {
    const response = await fetch('https://superintelligentreports.com/api/automation-alert', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ orderId: id, callbackToken, stage, failureReason }) });
    if (!response.ok) console.error('Failure alert email was not confirmed', response.status);
  } catch { console.error('Failure alert email request failed'); }
}
async function verifyOrderToken(id: string, supplied: string) {
  const { data, error } = await admin.from('report_orders').select('*').eq('id', id).maybeSingle();
  if (error || !data?.callback_token_hash || await hash(supplied) !== data.callback_token_hash) return null;
  return data;
}
async function verifyReviewToken(id: string, supplied: string) {
  const { data, error } = await admin.from('report_orders').select('*').eq('id', id).maybeSingle();
  if (error || !data) return null;
  const suppliedHash = await hash(supplied);
  const activeHashes: string[] = Array.isArray(data.review_token_hashes) ? data.review_token_hashes : [];
  if (data.review_token_hash && !activeHashes.includes(data.review_token_hash)) activeHashes.push(data.review_token_hash);
  if (!activeHashes.includes(suppliedHash)) return null;
  return data;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
  const origin = req.headers.get('origin');
  if (origin && origin !== 'https://superintelligentreports.com' && origin !== 'https://www.superintelligentreports.com') return json({ error: 'invalid_origin' }, 403);
  let body: any;
  try { body = await req.json(); } catch { return json({ error: 'invalid_json' }, 400); }

  // Keep the manual custom-request intake available while Claude generation is paused.
  // Catalog orders still require the automated workflow and remain paused.
  if (body.action === 'submit' && body.kind !== 'request') return json({ error: 'automation_paused' }, 503);
  try {
    if (body.action === 'submit') {
      const bearer = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
      if (!bearer) return json({ error: 'sign_in_required' }, 401);
      const auth = createClient(PROJECT_URL, ANON_KEY, { auth: { persistSession: false }, global: { headers: { Authorization: `Bearer ${bearer}` } } });
      const { data: who, error: authError } = await auth.auth.getUser(bearer);
      if (authError || !who.user) return json({ error: 'sign_in_required' }, 401);
      const kind = body.kind === 'request' ? 'request' : 'catalog';
      const name = String(body.name ?? '').trim();
      const email = String(body.email ?? '').trim();
      const invoiceDetails = String(body.invoiceDetails ?? '').trim();
      const prompt = String(body.prompt ?? '').trim();
      const orderNumber = String(body.orderNumber ?? '');
      const orderId = String(body.orderId ?? '');
      const report = kind === 'catalog' ? products[body.reportId] : null;
      const topic = String(body.topic ?? '').trim();
      const type = String(body.type ?? '').trim();
      const neededWithin = String(body.neededWithin ?? '').trim();
      const company = String(body.company ?? '').trim();
      if ((kind === 'catalog' && !report) || (kind === 'request' && (!topic || topic.length > 8000 || type.length > 100 || neededWithin.length > 80 || company.length > 500)) || !/^[0-9]{6}$/.test(orderNumber) || !/^[0-9a-f-]{36}$/i.test(orderId) || !name || name.length > 120 || !/^[^\s@<>(),;:]+@[^\s@<>(),;:]+\.[^\s@<>(),;:]+$/.test(email) || email.length > 254 || invoiceDetails.length > 500 || prompt.length > 3000) return json({ error: 'invalid_order' }, 400);
      const p = report ?? { title: `Special report: ${topic.slice(0, 100)}`, about: `${type || 'Special report'}; needed within ${neededWithin || 'to be agreed'}. ${topic}`, price: 'Scope and price to be confirmed' };
      const { data: existing } = await admin.from('report_orders').select('id,status,public_order_number').eq('client_order_id', orderId).maybeSingle();
      if (existing) return json({ accepted: true, id: existing.id, status: existing.status, orderNumber: existing.public_order_number });
      const callbackToken = token();
      const row = {
        user_id: who.user.id, client_order_id: orderId, order_kind: kind, public_order_number: orderNumber, report_id: kind === 'request' ? 'special-report' : body.reportId, product_title: p.title,
        product_summary: p.about, product_price: p.price, customer_name: name, customer_email: email,
        invoice_details: invoiceDetails, customer_prompt: kind === 'request' ? topic : prompt, status: 'queued', callback_token_hash: await hash(callbackToken),
      };
      const { data: created, error } = await admin.from('report_orders').insert(row).select('id,revision_count').single();
      if (error || !created) return json({ error: 'order_save_failed' }, 500);
      if (kind === 'request') return json({ accepted: true, id: created.id, orderNumber, status: 'queued' });
      try {
        const run = await fire({ ...row, id: created.id, revision_count: 0 }, callbackToken);
        await admin.from('report_orders').update({ status: 'generating', claude_session_id: run.claude_code_session_id, claude_session_url: run.claude_code_session_url, updated_at: new Date().toISOString() }).eq('id', created.id);
        return json({ accepted: true, id: created.id, orderNumber, status: 'generating' });
      } catch (e) {
        const reason = String(e).slice(0, 300);
        await admin.from('report_orders').update({ status: 'failed', failure_reason: reason, updated_at: new Date().toISOString() }).eq('id', created.id);
        await notifyFailure(created.id, callbackToken, 'routine_start', reason);
        return json({ error: 'claude_unavailable' }, 503);
      }
    }

    if (body.action === 'complete') {
      const id = String(body.orderId ?? ''), callbackToken = String(body.callbackToken ?? '');
      if (!id || !callbackToken) return json({ error: 'invalid_callback' }, 400);
      const order = await verifyOrderToken(id, callbackToken);
      if (!order) return json({ error: 'invalid_callback' }, 401);
      if (body.error) {
        const reason = String(body.error).slice(0, 500);
        await admin.from('report_orders').update({ status: 'failed', failure_reason: reason, updated_at: new Date().toISOString() }).eq('id', id);
        await notifyFailure(id, callbackToken, 'presentation_generation', reason);
        return json({ accepted: true, status: 'failed' });
      }
      const html = String(body.html ?? '');
      const pptxBase64 = String(body.pptxBase64 ?? '');
      if (html.length < 500 || html.length > 2_500_000 || !/<html[\s>]/i.test(html) || !/<\/html\s*>/i.test(html) || pptxBase64.length < 1000 || pptxBase64.length > 5_000_000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(pptxBase64)) return json({ error: 'invalid_presentation' }, 400);
      let pptxBytes: Uint8Array;
      try {
        const binary = atob(pptxBase64);
        pptxBytes = Uint8Array.from(binary, char => char.charCodeAt(0));
      } catch { return json({ error: 'invalid_presentation_file' }, 400); }
      if (pptxBytes[0] !== 0x50 || pptxBytes[1] !== 0x4b) return json({ error: 'invalid_presentation_file' }, 400);
      const path = `${id}/draft-r${order.revision_count}.html`;
      const { error: uploadError } = await admin.storage.from('presentations').upload(path, new Blob([html], { type: 'text/html; charset=utf-8' }), { contentType: 'text/html; charset=utf-8', upsert: true });
      if (uploadError) return json({ error: 'presentation_upload_failed' }, 500);
      const pptxPath = `${id}/draft-r${order.revision_count}.pptx`;
      const { error: pptxUploadError } = await admin.storage.from('presentations').upload(pptxPath, pptxBytes, { contentType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', upsert: true });
      if (pptxUploadError) return json({ error: 'powerpoint_upload_failed' }, 500);
      const { error: updateError } = await admin.from('report_orders').update({ presentation_path: path, presentation_pptx_path: pptxPath, status: 'awaiting_review', review_notes: '', failure_reason: null, updated_at: new Date().toISOString() }).eq('id', id);
      if (updateError) return json({ error: 'order_update_failed' }, 500);
      return json({ accepted: true, status: 'awaiting_review' });
    }

    if (body.action === 'failure_context') {
      const order = await verifyOrderToken(String(body.orderId ?? ''), String(body.callbackToken ?? ''));
      if (!order || order.status !== 'failed') return json({ error: 'invalid_callback' }, 401);
      return json({ orderNumber: order.public_order_number, productTitle: order.product_title, customerName: order.customer_name, customerEmail: order.customer_email, sessionUrl: order.claude_session_url });
    }

    if (body.action === 'email_context') {
      const order = await verifyOrderToken(String(body.orderId ?? ''), String(body.callbackToken ?? ''));
      if (!order || order.status !== 'awaiting_review' || !order.presentation_path) return json({ error: 'invalid_callback' }, 401);
      const reviewToken = token();
      const reviewTokenHash = await hash(reviewToken);
      const reviewTokenHashes: string[] = Array.isArray(order.review_token_hashes) ? [...order.review_token_hashes] : [];
      if (order.review_token_hash && !reviewTokenHashes.includes(order.review_token_hash)) reviewTokenHashes.push(order.review_token_hash);
      reviewTokenHashes.push(reviewTokenHash);
      const { error } = await admin.from('report_orders').update({ review_token_hash: reviewTokenHash, review_token_hashes: [...new Set(reviewTokenHashes)], updated_at: new Date().toISOString() }).eq('id', order.id);
      if (error) return json({ error: 'review_token_failed' }, 500);
      const reviewUrl = `https://superintelligentreports.com/review.html?orderId=${encodeURIComponent(order.id)}&token=${encodeURIComponent(reviewToken)}`;
      return json({ id: order.id, orderNumber: order.public_order_number, productTitle: order.product_title, customerName: order.customer_name, customerEmail: order.customer_email, revision: order.revision_count, reviewToken, reviewUrl });
    }

    if (body.action === 'email_sent') {
      const order = await verifyOrderToken(String(body.orderId ?? ''), String(body.callbackToken ?? ''));
      if (!order || order.status !== 'awaiting_review') return json({ error: 'invalid_callback' }, 401);
      await admin.from('report_orders').update({ review_email_sent_at: new Date().toISOString() }).eq('id', order.id);
      return json({ accepted: true });
    }

    if (body.action === 'review') {
      const id = String(body.orderId ?? ''), reviewToken = String(body.token ?? '');
      const order = await verifyReviewToken(id, reviewToken);
      if (!order) return json({ error: 'invalid_or_expired_link' }, 401);
      if (body.mode === 'view') {
        const { data, error } = await admin.storage.from('presentations').createSignedUrl(order.presentation_path, order.status === 'approved' ? 60 * 60 * 24 * 30 : 3600);
        if (error || !data?.signedUrl) return json({ error: 'preview_unavailable' }, 500);
        const { data: pptx, error: pptxError } = await admin.storage.from('presentations').createSignedUrl(order.presentation_pptx_path, order.status === 'approved' ? 60 * 60 * 24 * 30 : 3600, { download: `${order.product_title}.pptx` });
        if (pptxError || !pptx?.signedUrl) return json({ error: 'powerpoint_unavailable' }, 500);
        return json({ status: order.status, orderNumber: order.public_order_number, productTitle: order.product_title, revision: order.revision_count, previewUrl: data.signedUrl, pptxUrl: pptx.signedUrl, ...(order.status === 'approved' ? { customerLink: pptx.signedUrl } : {}) });
      }
      if (body.mode === 'approve') {
        if (order.status !== 'awaiting_review' || !order.presentation_pptx_path) return json({ error: 'not_ready_for_review' }, 409);
        const { data, error } = await admin.storage.from('presentations').createSignedUrl(order.presentation_pptx_path, 60 * 60 * 24 * 30, { download: `${order.product_title}.pptx` });
        if (error || !data?.signedUrl) return json({ error: 'customer_link_unavailable' }, 500);
        const { error: updateError } = await admin.from('report_orders').update({ status: 'approved', review_token_hash: null, review_token_hashes: [], updated_at: new Date().toISOString() }).eq('id', id);
        if (updateError) return json({ error: 'approval_failed' }, 500);
        return json({ status: 'approved', customerLink: data.signedUrl });
      }
      if (body.mode === 'revise') {
        const notes = String(body.notes ?? '').trim();
        if (order.status !== 'awaiting_review' || notes.length < 5 || notes.length > 3000) return json({ error: 'revision_notes_required' }, 400);
        const callbackToken = token();
        const revision = order.revision_count + 1;
        await admin.from('report_orders').update({ status: 'revision_requested', revision_count: revision, review_notes: notes, callback_token_hash: await hash(callbackToken), review_token_hash: null, review_token_hashes: [], updated_at: new Date().toISOString() }).eq('id', id);
        try {
          const run = await fire({ ...order, revision_count: revision }, callbackToken, notes);
          await admin.from('report_orders').update({ status: 'generating', claude_session_id: run.claude_code_session_id, claude_session_url: run.claude_code_session_url, updated_at: new Date().toISOString() }).eq('id', id);
          return json({ status: 'generating' });
        } catch {
          await admin.from('report_orders').update({ status: 'failed', failure_reason: 'Claude could not start the requested revision.', updated_at: new Date().toISOString() }).eq('id', id);
          return json({ error: 'revision_unavailable' }, 503);
        }
      }
      return json({ error: 'invalid_action' }, 400);
    }
    return json({ error: 'invalid_action' }, 400);
  } catch (e) {
    console.error('report-orders failed', String(e).slice(0, 300));
    return json({ error: 'internal_error' }, 500);
  }
});
