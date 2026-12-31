import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const PROJECT_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
const allowedOrigins = new Set(['https://superintelligentreports.com', 'https://www.superintelligentreports.com']);
const admin = createClient(PROJECT_URL, SERVICE_KEY, { auth: { persistSession: false } });
const json = (body: unknown, status = 200, origin = 'https://superintelligentreports.com') => Response.json(body, { status, headers: {
  'Access-Control-Allow-Origin': origin,
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Vary': 'Origin',
} });

Deno.serve(async req => {
  const origin = req.headers.get('origin') || 'https://superintelligentreports.com';
  if (!allowedOrigins.has(origin)) return json({ error: 'invalid_origin' }, 403, 'https://superintelligentreports.com');
  if (req.method === 'OPTIONS') return new Response('ok', { headers: {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  } });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405, origin);

  const bearer = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!bearer) return json({ error: 'sign_in_required' }, 401, origin);
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: 'invalid_json' }, 400, origin); }

  const auth = createClient(PROJECT_URL, ANON_KEY, { auth: { persistSession: false }, global: { headers: { Authorization: `Bearer ${bearer}` } } });
  const { data: { user }, error: authError } = await auth.auth.getUser(bearer);
  if (authError || !user?.email || !user.email_confirmed_at) return json({ error: 'sign_in_required' }, 401, origin);

  if (body.action === 'export') {
    const [{ data: profile, error: profileError }, { data: purchases, error: purchasesError }, { data: orders, error: ordersError }] = await Promise.all([
      auth.from('profiles').select('terms_version,terms_at').eq('id', user.id).maybeSingle(),
      auth.from('purchases').select('email,report_id').eq('email', user.email!.toLowerCase()),
      admin.from('report_orders').select('public_order_number,order_kind,report_id,product_title,product_summary,product_price,customer_name,customer_email,invoice_details,customer_prompt,status,created_at,updated_at').eq('user_id', user.id).order('created_at', { ascending: false }),
    ]);
    if (profileError || purchasesError || ordersError) return json({ error: 'export_unavailable' }, 500, origin);
    const metadata = user.user_metadata || {};
    return json({
      account: { id: user.id, email: user.email, created_at: user.created_at, full_name: metadata.full_name || '', company: metadata.company || '', title: metadata.title || '', country: metadata.country || '' },
      terms: profile || null,
      purchased_reports: purchases || [],
      custom_report_orders: orders || [],
      generated_at: new Date().toISOString(),
    }, 200, origin);
  }

  if (body.action === 'delete') {
    const email = String(body.email || '').trim();
    const password = String(body.password || '');
    if (body.confirm !== 'DELETE' || !email || !password || !user.email || email.toLowerCase() !== user.email.toLowerCase()) return json({ error: 'confirmation_required' }, 400, origin);

    const reauth = createClient(PROJECT_URL, ANON_KEY, { auth: { persistSession: false } });
    const { data: verified, error: passwordError } = await reauth.auth.signInWithPassword({ email: user.email, password });
    if (passwordError || verified.user?.id !== user.id) return json({ error: 'invalid_credentials' }, 401, origin);

    await reauth.auth.signOut({ scope: 'local' });
    const { data: active, error: activeError } = await admin.from('report_orders').select('public_order_number').eq('user_id', user.id).in('status', ['queued', 'generating', 'awaiting_review', 'revision_requested']);
    if (activeError) return json({ error: 'deletion_check_failed' }, 500, origin);
    if (active?.length) return json({ error: 'active_orders', orderNumbers: active.map(order => order.public_order_number) }, 409, origin);

    const { data: orders, error: orderError } = await admin.from('report_orders').select('id,presentation_path,presentation_pptx_path').eq('user_id', user.id);
    if (orderError) return json({ error: 'deletion_check_failed' }, 500, origin);
    const paths: string[] = [];
    for (const order of orders || []) {
      if (!order.presentation_path && !order.presentation_pptx_path) continue;
      for (let offset = 0; ; offset += 100) {
        const { data: files, error } = await admin.storage.from('presentations').list(order.id, { offset, limit: 100 });
        if (error || !files) return json({ error: 'deletion_check_failed' }, 500, origin);
        for (const file of files) paths.push(order.id + '/' + file.name);
        if (files.length < 100) break;
      }
    }

    const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);
    if (deleteError) return json({ error: 'deletion_failed' }, 500, origin);

    let cleanupComplete = true;
    const { error: purchaseCleanupError } = await admin.from('purchases').delete().eq('email', user.email.toLowerCase());
    if (purchaseCleanupError) cleanupComplete = false;
    for (let i = 0; i < paths.length; i += 100) {
      const { error } = await admin.storage.from('presentations').remove(paths.slice(i, i + 100));
      if (error) cleanupComplete = false;
    }
    return json({ deleted: true, cleanupComplete }, 200, origin);
  }
  return json({ error: 'invalid_action' }, 400, origin);
});
