/* ====================================================================
 * Quote Builder v2 — Clients view + item library view.
 * Load order 6 of 8.
 * Part of the modular source for aeun-quote-builder.html.
 * Classic scripts, loaded in order (1-8). Top-level var/function
 * declarations are shared across the modules via the global scope.
 * DO NOT edit the built file by hand — edit the module, then run
 * build.py (see README.md) to verify and re-package.
 * ==================================================================== */
'use strict';
/* ================= CLIENTS ================= */
function openClientModal(c) {
  var isNew = !c;
  c = c || { name: '', company: '', email: '', phone: '', address: '' };
  openModal(isNew ? 'New client' : 'Edit client', isNew ? 'Clients are saved so you can pick them when creating a quote.' : '',
    '<div class="form-grid">' +
    '<div class="field"><label>Full name *</label><input id="cmName" value="' + esc(c.name) + '" /></div>' +
    '<div class="field"><label>Company</label><input id="cmCompany" value="' + esc(c.company) + '" /></div>' +
    '<div class="field"><label>Email</label><input id="cmEmail" type="email" value="' + esc(c.email) + '" /></div>' +
    '<div class="field"><label>Phone</label><input id="cmPhone" value="' + esc(c.phone) + '" /></div>' +
    '<div class="field full"><label>Address</label><textarea id="cmAddress" style="min-height:56px">' + esc(c.address) + '</textarea></div></div>',
    [
      { label: 'Cancel' },
      { label: isNew ? 'Add client' : 'Save changes', primary: true, onClick: function () {
        var name = $('cmName').value.trim();
        if (!name) { toast('Please enter the client name.'); return; }
        if (isNew) { state.clients.push({ id: uid(), name: name, company: $('cmCompany').value.trim(), email: $('cmEmail').value.trim(), phone: $('cmPhone').value.trim(), address: $('cmAddress').value.trim() }); toast('Client added: ' + name); }
        else {
          c.name = name; c.company = $('cmCompany').value.trim(); c.email = $('cmEmail').value.trim(); c.phone = $('cmPhone').value.trim(); c.address = $('cmAddress').value.trim();
          toast('Client saved.');
        }
        save();
        if (currentView === 'clients') renderClients();
        if (currentView === 'dashboard') renderDashboard();
      } }
    ]);
}
$('btnClientsNew').addEventListener('click', function () { openClientModal(null); });
function renderClients() {
  var q = ($('clientSearch').value || '').trim().toLowerCase();
  var rows = state.clients.filter(function (c) {
    return !q || (c.name + ' ' + (c.company || '') + ' ' + (c.email || '')).toLowerCase().indexOf(q) > -1;
  });
  $('clientEmpty').innerHTML = '';
  if (!state.clients.length) {
    $('clientRows').innerHTML = '';
    $('clientEmpty').innerHTML = emptyHTML(ICON_USERS, 'No clients yet', 'Add the people and companies you quote for. Their details print on quotes and invoices automatically.', 'Add your first client', 'cNew');
    var b = document.querySelector('[data-empty-btn="cNew"]'); if (b) b.addEventListener('click', function () { openClientModal(null); });
    return;
  }
  if (!rows.length) { $('clientRows').innerHTML = ''; $('clientEmpty').innerHTML = '<div class="empty"><h3>No clients match</h3><p>Try a different search.</p></div>'; return; }
  $('clientRows').innerHTML = rows.map(function (c) {
    var qs = state.quotes.filter(function (x) { return x.clientId === c.id; });
    var total = qs.reduce(function (s, x) { return s + calcTotals(x).total; }, 0);
    var contact = [c.company, c.email, c.phone].filter(Boolean).join(' · ') || '—';
    return '<tr><td><b>' + esc(c.name) + '</b>' + (c.address ? '<div style="font-size:12.5px;color:var(--muted)">' + esc(c.address) + '</div>' : '') + '</td>' +
      '<td>' + esc(contact) + '</td><td class="r">' + qs.length + '</td><td class="r"><b>' + money(total) + '</b></td>' +
      '<td><div class="row-actions"><button class="btn sm" data-cact="edit" data-id="' + c.id + '">Edit</button>' +
      '<button class="btn sm ghost" data-cact="quote" data-id="' + c.id + '">New quote</button>' +
      '<button class="icon-btn red" data-cact="del" data-id="' + c.id + '" title="Delete client" aria-label="Delete client"><svg class="ic" viewBox="0 0 24 24"><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg></button></div></td></tr>';
  }).join('');
  document.querySelectorAll('#clientRows [data-cact]').forEach(function (b) {
    b.addEventListener('click', function () {
      var c = clientById(b.dataset.id); if (!c) return;
      if (b.dataset.cact === 'edit') openClientModal(c);
      if (b.dataset.cact === 'quote') { openEditor(null); ed.clientId = c.id; fillEditor(); }
      if (b.dataset.cact === 'del') {
        confirmModal('Delete this client?', c.name + ' will be removed. Their existing quotes and invoices stay, but will no longer show a client name.', 'Delete client', function () {
          state.clients = state.clients.filter(function (x) { return x.id !== c.id; });
          save(); renderClients(); toast('Client deleted.');
        });
      }
    });
  });
}
$('clientSearch').addEventListener('input', renderClients);

/* ================= ITEM LIBRARY ================= */
function openItemModal(it) {
  var isNew = !it;
  it = it || { desc: '', type: 'Labour', unit: 'each', price: 0 };
  var unitOpts = UNITS.map(function (u) { return '<option' + (u === it.unit ? ' selected' : '') + '>' + u + '</option>'; }).join('');
  openModal(isNew ? 'New library item' : 'Edit library item', 'Saved items can be added to any quote in one click.',
    '<div class="field"><label>Description *</label><input id="imDesc" value="' + esc(it.desc) + '" placeholder="e.g. Labour — carpenter, per hour" /></div>' +
    '<div class="form-grid"><div class="field"><label>Type</label><select id="imType"><option' + (it.type === 'Material' ? ' selected' : '') + '>Material</option><option' + (it.type === 'Labour' ? ' selected' : '') + '>Labour</option></select></div>' +
    '<div class="field"><label>Unit</label><select id="imUnit">' + unitOpts + '</select></div>' +
    '<div class="field"><label>Default price</label><input id="imPrice" type="number" min="0" step="0.01" value="' + esc(it.price) + '" /></div></div>',
    [
      { label: 'Cancel' },
      { label: isNew ? 'Add item' : 'Save changes', primary: true, onClick: function () {
        var desc = $('imDesc').value.trim();
        if (!desc) { toast('Please enter a description.'); return; }
        if (isNew) state.items.push({ id: uid(), desc: desc, type: $('imType').value, unit: $('imUnit').value, price: parseFloat($('imPrice').value) || 0 });
        else { it.desc = desc; it.type = $('imType').value; it.unit = $('imUnit').value; it.price = parseFloat($('imPrice').value) || 0; }
        save(); renderLibrary(); toast(isNew ? 'Item added to library.' : 'Item saved.');
      } }
    ]);
}
$('btnLibNew').addEventListener('click', function () { openItemModal(null); });
function renderLibrary() {
  $('libEmpty').innerHTML = '';
  if (!state.items.length) {
    $('libRows').innerHTML = '';
    $('libEmpty').innerHTML = emptyHTML(ICON_BOX, 'Your library is empty', 'Save the materials and labour lines you quote again and again — hourly rates, common materials, call-out fees — and add them to quotes in one click.', 'Add your first item', 'lNew');
    var b = document.querySelector('[data-empty-btn="lNew"]'); if (b) b.addEventListener('click', function () { openItemModal(null); });
    return;
  }
  $('libRows').innerHTML = state.items.map(function (it) {
    return '<tr><td><b>' + esc(it.desc) + '</b></td><td><span class="badge ' + (it.type === 'Material' ? 'b-sent' : 'b-accepted') + '">' + esc(it.type) + '</span></td>' +
      '<td>' + esc(it.unit) + '</td><td class="r"><b>' + money(it.price) + '</b></td>' +
      '<td><div class="row-actions"><button class="btn sm" data-lact="edit" data-id="' + it.id + '">Edit</button>' +
      '<button class="icon-btn red" data-lact="del" data-id="' + it.id + '" title="Delete item" aria-label="Delete item"><svg class="ic" viewBox="0 0 24 24"><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg></button></div></td></tr>';
  }).join('');
  document.querySelectorAll('#libRows [data-lact]').forEach(function (b) {
    b.addEventListener('click', function () {
      var it = null; state.items.forEach(function (x) { if (x.id === b.dataset.id) it = x; });
      if (!it) return;
      if (b.dataset.lact === 'edit') openItemModal(it);
      if (b.dataset.lact === 'del') confirmModal('Delete this item?', '"' + it.desc + '" will be removed from the library. Quotes that already use it are not affected.', 'Delete item', function () {
        state.items = state.items.filter(function (x) { return x.id !== it.id; });
        save(); renderLibrary(); toast('Item deleted.');
      });
    });
  });
}
