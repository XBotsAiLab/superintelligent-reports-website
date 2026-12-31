(() => {
  const $ = id => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const orderId = params.get('orderId') || '';
  const token = params.get('token') || '';
  const status = text => { $('status').textContent = text; };
  async function call(mode, extra = {}) {
    const { data, error } = await supabase.createClient(SETTINGS.supabaseUrl, SETTINGS.supabaseKey).functions.invoke('report-orders', { body: { action: 'review', mode, orderId, token, ...extra } });
    if (error || data?.error) throw new Error(data?.error || 'Request failed.');
    return data;
  }
  function showCustomerLink(url) {
    $('actions').classList.add('hidden');
    $('result').classList.remove('hidden');
    $('result').innerHTML = '<h2>Approved</h2><p>Copy this private PowerPoint download link and send it to the customer.</p><div class="row"><input id="customerLink" readonly><button class="btn" id="copy">Copy link</button></div><p><a id="openLink" target="_blank" rel="noopener noreferrer">Download the PowerPoint</a></p>';
    $('customerLink').value = url;
    $('openLink').href = url;
    $('copy').onclick = async () => { await navigator.clipboard.writeText(url); $('copy').textContent = 'Copied'; };
  }
  async function init() {
    if (!/^[0-9a-f-]{36}$/i.test(orderId) || token.length < 60) { status('This review link is incomplete or invalid.'); return; }
    try {
      const data = await call('view');
      $('title').textContent = data.productTitle;
      $('version').textContent = `Draft ${data.revision + 1}`;
      $('deck').src = data.previewUrl;
      $('draftDownload').href = data.pptxUrl;
      $('draftDownload').classList.remove('hidden');
      $('review').classList.remove('hidden');
      if (data.status === 'approved') showCustomerLink(data.customerLink);
      status('');
    } catch { status('This review link has expired or is no longer available. Ask for a new review email.'); }
  }
  $('approve').onclick = async () => {
    $('approve').disabled = true;
    try { const data = await call('approve'); showCustomerLink(data.customerLink); }
    catch { status('Could not approve this draft. Refresh and try again.'); $('approve').disabled = false; }
  };
  $('revise').onclick = async () => {
    const notes = $('notes').value.trim();
    if (notes.length < 5) { status('Add a few details about what you want changed.'); return; }
    $('revise').disabled = true;
    try { await call('revise', { notes }); $('actions').classList.add('hidden'); status('Feedback sent. Claude is preparing the next draft. Both reviewers will get a new email when it is ready.'); }
    catch { status('Could not send the revision request. Refresh and try again.'); $('revise').disabled = false; }
  };
  init();
})();
