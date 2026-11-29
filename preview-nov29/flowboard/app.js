/* FlowBoard — Kanban Project & Task Board. Pure JavaScript, zero dependencies.
   Structure: (1) pure data model — testable in Node, (2) browser UI guarded by
   `typeof window !== 'undefined'`. */
'use strict';

/* ---------------- Pure model ---------------- */
let _counter = 0;
function uid(prefix) {
  _counter += 1;
  return (prefix || 'id') + '_' + Date.now().toString(36) + '_' + _counter + '_' +
    Math.floor(Math.random() * 1e6).toString(36);
}
const PRIORITIES = ['Low', 'Med', 'High'];
const DEFAULT_COLUMNS = ['To Do', 'In Progress', 'Done'];

function createCard(data) {
  data = data || {};
  return {
    id: uid('card'),
    title: String(data.title || 'Untitled card').trim() || 'Untitled card',
    description: String(data.description || ''),
    dueDate: data.dueDate || '',
    priority: PRIORITIES.includes(data.priority) ? data.priority : 'Med',
    labels: Array.isArray(data.labels)
      ? data.labels.map(s => String(s).trim()).filter(Boolean)
      : String(data.labels || '').split(',').map(s => s.trim()).filter(Boolean),
    createdAt: data.createdAt || new Date().toISOString()
  };
}
function createColumn(title) {
  return { id: uid('col'), title: String(title || 'New Column').trim() || 'New Column', cards: [] };
}
function createBoard(name) {
  const board = { id: uid('board'), name: String(name || 'Untitled Board').trim() || 'Untitled Board',
    columns: [], createdAt: new Date().toISOString() };
  DEFAULT_COLUMNS.forEach(t => board.columns.push(createColumn(t)));
  return board;
}
function createState() { return { version: 1, boards: [], activeBoardId: null }; }

function addBoard(state, name) {
  const b = createBoard(name); state.boards.push(b); state.activeBoardId = b.id; return b;
}
function findBoard(state, boardId) { return state.boards.find(b => b.id === boardId) || null; }
function deleteBoard(state, boardId) {
  const i = state.boards.findIndex(b => b.id === boardId);
  if (i === -1) return false;
  state.boards.splice(i, 1);
  if (state.activeBoardId === boardId)
    state.activeBoardId = state.boards.length ? state.boards[0].id : null;
  return true;
}
function addColumn(board, title) {
  const c = createColumn(title); board.columns.push(c); return c;
}
function findColumn(board, columnId) {
  return board ? board.columns.find(c => c.id === columnId) || null : null;
}
function deleteColumn(board, columnId) {
  const i = board.columns.findIndex(c => c.id === columnId);
  if (i === -1) return false; board.columns.splice(i, 1); return true;
}
function addCard(board, columnId, data) {
  const col = findColumn(board, columnId); if (!col) return null;
  const card = createCard(data); col.cards.push(card); return card;
}
function findCard(board, cardId) {
  if (!board) return null;
  for (const col of board.columns) {
    const idx = col.cards.findIndex(c => c.id === cardId);
    if (idx !== -1) return { card: col.cards[idx], column: col, index: idx };
  }
  return null;
}
function updateCard(board, cardId, data) {
  const hit = findCard(board, cardId); if (!hit) return null;
  const fresh = createCard(Object.assign({}, hit.card, data, { createdAt: hit.card.createdAt }));
  fresh.id = hit.card.id; hit.column.cards[hit.index] = fresh; return fresh;
}
function deleteCard(board, cardId) {
  const hit = findCard(board, cardId); if (!hit) return false;
  hit.column.cards.splice(hit.index, 1); return true;
}
function moveCard(board, cardId, toColumnId, toIndex) {
  const hit = findCard(board, cardId); const target = findColumn(board, toColumnId);
  if (!hit || !target) return false;
  hit.column.cards.splice(hit.index, 1);
  let idx = (typeof toIndex === 'number') ? toIndex : target.cards.length;
  idx = Math.max(0, Math.min(idx, target.cards.length));
  target.cards.splice(idx, 0, hit.card); return true;
}
function isDoneColumn(col) { return /^(done|complete|completed)$/i.test(col.title.trim()); }
function computeProgress(board) {
  if (!board) return { total: 0, done: 0, percent: 0, perColumn: [] };
  let total = 0, done = 0; const perColumn = [];
  board.columns.forEach(col => {
    total += col.cards.length; if (isDoneColumn(col)) done += col.cards.length;
    perColumn.push({ columnId: col.id, title: col.title, count: col.cards.length });
  });
  return { total, done, percent: total ? Math.round((done / total) * 100) : 0, perColumn };
}
function isOverdue(card, now) {
  if (!card.dueDate) return false;
  const today = (now ? new Date(now) : new Date()); today.setHours(0, 0, 0, 0);
  const due = new Date(card.dueDate + 'T00:00:00'); return !isNaN(due) && due < today;
}
function cardMatches(card, query, priority) {
  if (priority && card.priority !== priority) return false;
  if (!query) return true; const q = String(query).toLowerCase();
  return card.title.toLowerCase().includes(q) || card.description.toLowerCase().includes(q) ||
    card.labels.some(l => l.toLowerCase().includes(q));
}
function serializeBoard(board) { return JSON.stringify(board, null, 2); }
function serializeState(state) { return JSON.stringify(state); }
function validateBoard(obj) {
  if (!obj || typeof obj !== 'object' || !Array.isArray(obj.columns)) return null;
  const board = { id: obj.id || uid('board'), name: String(obj.name || 'Imported Board'),
    columns: [], createdAt: obj.createdAt || new Date().toISOString() };
  obj.columns.forEach(c => {
    if (!c || !Array.isArray(c.cards)) return;
    const col = { id: c.id || uid('col'), title: String(c.title || 'Column'), cards: [] };
    c.cards.forEach(raw => { const card = createCard(raw); if (raw.id) card.id = raw.id; col.cards.push(card); });
    board.columns.push(col);
  });
  return board;
}
function parseBoard(json) {
  let obj; try { obj = typeof json === 'string' ? JSON.parse(json) : json; } catch (e) { return null; }
  return validateBoard(obj);
}
function createDemoBoard() {
  const b = createBoard('Website Redesign');
  const [todo, doing, done] = b.columns;
  const seed = [
    [todo, { title: 'Audit current homepage', description: 'List what works, what is slow, and what confuses visitors.', dueDate: '', priority: 'High', labels: ['research'] }],
    [todo, { title: 'Draft new hero copy', description: 'One clear promise, one call to action.', dueDate: '', priority: 'Med', labels: ['copy', 'design'] }],
    [todo, { title: 'Pick colour palette', description: 'Two colours max, check contrast.', dueDate: '', priority: 'Low', labels: ['design'] }],
    [doing, { title: 'Build responsive nav', description: 'Mobile menu first, then desktop.', dueDate: '', priority: 'High', labels: ['dev'] }],
    [doing, { title: 'Compress product images', description: 'Target under 200 KB each.', dueDate: '2020-01-15', priority: 'Med', labels: ['dev', 'performance'] }],
    [done, { title: 'Set up staging site', description: 'Mirror of production for safe testing.', dueDate: '', priority: 'Med', labels: ['dev'] }],
    [done, { title: 'Interview 3 customers', description: 'Notes saved in the shared folder.', dueDate: '', priority: 'Low', labels: ['research'] }]
  ];
  seed.forEach(([col, data]) => { const c = createCard(data); col.cards.push(c); });
  return b;
}
function createDemoState() { const s = createState(); const b = createDemoBoard(); s.boards.push(b); s.activeBoardId = b.id; return s; }

const Model = { uid, PRIORITIES, DEFAULT_COLUMNS, createCard, createColumn, createBoard, createState,
  addBoard, findBoard, deleteBoard, addColumn, findColumn, deleteColumn, addCard, findCard, updateCard,
  deleteCard, moveCard, isDoneColumn, computeProgress, isOverdue, cardMatches, serializeBoard,
  serializeState, validateBoard, parseBoard, createDemoBoard, createDemoState };
if (typeof module !== 'undefined' && module.exports) module.exports = Model;

/* ---------------- Browser UI ---------------- */
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  const KEY = 'flowboard_state_v1';
  let state = load(); let query = ''; let priorityFilter = '';
  let editing = null; // {cardId, columnId} | null

  function load() {
    try { const raw = localStorage.getItem(KEY); if (raw) { const p = JSON.parse(raw);
      if (p && Array.isArray(p.boards)) return p; } } catch (e) { /* fall through */ }
    return createDemoState();
  }
  function save() { try { localStorage.setItem(KEY, serializeState(state)); } catch (e) { alert('Could not save (storage full or blocked).'); } }
  const $ = s => document.querySelector(s);
  const active = () => findBoard(state, state.activeBoardId);
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

  function render() {
    const board = active();
    const sel = $('#boardSelect'); sel.innerHTML = '';
    state.boards.forEach(b => { const o = document.createElement('option'); o.value = b.id; o.textContent = b.name; sel.appendChild(o); });
    if (board) sel.value = board.id;
    const boardEl = $('#board'); boardEl.innerHTML = '';
    $('#emptyState').style.display = board ? 'none' : 'block';
    if (!board) { $('#progressText').textContent = 'No board selected'; $('#progressFill').style.width = '0%'; return; }
    const p = computeProgress(board);
    $('#progressText').textContent = board.name + ' — ' + p.done + ' of ' + p.total + ' cards done (' + p.percent + '%)';
    $('#progressFill').style.width = p.percent + '%';

    board.columns.forEach(col => {
      const visible = col.cards.filter(c => cardMatches(c, query, priorityFilter));
      const section = document.createElement('section'); section.className = 'column'; section.dataset.columnId = col.id;
      section.innerHTML =
        '<header class="col-head"><h2>' + esc(col.title) + '</h2><span class="count">' + col.cards.length + '</span>' +
        '<button class="icon" data-act="rename-col" title="Rename column">✎</button>' +
        '<button class="icon" data-act="delete-col" title="Delete column">×</button></header>' +
        '<div class="cards"></div>' +
        '<button class="add-card" data-act="add-card">+ Add card</button>';
      const wrap = section.querySelector('.cards');
      visible.forEach(card => wrap.appendChild(cardEl(board, col, card)));
      wrap.addEventListener('dragover', e => { e.preventDefault(); wrap.classList.add('drag-over'); });
      wrap.addEventListener('dragleave', () => wrap.classList.remove('drag-over'));
      wrap.addEventListener('drop', e => {
        e.preventDefault(); wrap.classList.remove('drag-over');
        const cardId = e.dataTransfer.getData('text/plain');
        if (cardId && moveCard(board, cardId, col.id)) { save(); render(); }
      });
      section.addEventListener('click', e => {
        const btn = e.target.closest('[data-act]'); if (!btn) return; const act = btn.dataset.act;
        if (act === 'add-card') openModal(col.id, null);
        if (act === 'rename-col') { const t = prompt('Column name:', col.title); if (t && t.trim()) { col.title = t.trim(); save(); render(); } }
        if (act === 'delete-col') { if (confirm('Delete column "' + col.title + '" and its ' + col.cards.length + ' card(s)?')) { deleteColumn(board, col.id); save(); render(); } }
      });
      boardEl.appendChild(section);
    });
  }

  function cardEl(board, col, card) {
    const el = document.createElement('article');
    el.className = 'card priority-' + card.priority.toLowerCase() + (isOverdue(card) && !isDoneColumn(col) ? ' overdue' : '');
    el.draggable = true;
    const labels = card.labels.map(l => '<span class="label">' + esc(l) + '</span>').join('');
    el.innerHTML =
      '<div class="card-top"><span class="badge">' + esc(card.priority) + '</span>' +
      (card.dueDate ? '<span class="due">' + esc(card.dueDate) + (isOverdue(card) && !isDoneColumn(col) ? ' · overdue' : '') + '</span>' : '') + '</div>' +
      '<h3>' + esc(card.title) + '</h3>' +
      (card.description ? '<p>' + esc(card.description) + '</p>' : '') +
      (labels ? '<div class="labels">' + labels + '</div>' : '') +
      '<div class="card-actions">' +
      '<button data-m="left" title="Move left">←</button><button data-m="right" title="Move right">→</button>' +
      '<button data-m="edit">Edit</button><button data-m="del">Delete</button></div>';
    el.addEventListener('dragstart', e => { e.dataTransfer.setData('text/plain', card.id); el.classList.add('dragging'); });
    el.addEventListener('dragend', () => el.classList.remove('dragging'));
    el.querySelector('.card-actions').addEventListener('click', e => {
      const b = e.target.closest('[data-m]'); if (!b) return; const m = b.dataset.m;
      const idx = board.columns.findIndex(c => c.id === col.id);
      if (m === 'edit') openModal(col.id, card);
      if (m === 'del' && confirm('Delete this card?')) { deleteCard(board, card.id); save(); render(); }
      if (m === 'left' && board.columns[idx - 1]) { moveCard(board, card.id, board.columns[idx - 1].id); save(); render(); }
      if (m === 'right' && board.columns[idx + 1]) { moveCard(board, card.id, board.columns[idx + 1].id); save(); render(); }
    });
    return el;
  }

  /* Modal */
  function openModal(columnId, card) {
    editing = { columnId, cardId: card ? card.id : null };
    $('#modalTitle').textContent = card ? 'Edit card' : 'New card';
    $('#fTitle').value = card ? card.title : ''; $('#fDesc').value = card ? card.description : '';
    $('#fDue').value = card ? card.dueDate : ''; $('#fPriority').value = card ? card.priority : 'Med';
    $('#fLabels').value = card ? card.labels.join(', ') : '';
    $('#modal').classList.add('open'); $('#fTitle').focus();
  }
  function closeModal() { $('#modal').classList.remove('open'); editing = null; }

  document.addEventListener('DOMContentLoaded', () => {
    render();
    $('#boardSelect').addEventListener('change', e => { state.activeBoardId = e.target.value; save(); render(); });
    $('#newBoard').addEventListener('click', () => { const n = prompt('Board name:'); if (n && n.trim()) { addBoard(state, n.trim()); save(); render(); } });
    $('#renameBoard').addEventListener('click', () => { const b = active(); if (!b) return; const n = prompt('Board name:', b.name); if (n && n.trim()) { b.name = n.trim(); save(); render(); } });
    $('#deleteBoard').addEventListener('click', () => { const b = active(); if (b && confirm('Delete board "' + b.name + '"?')) { deleteBoard(state, b.id); save(); render(); } });
    $('#addColumn').addEventListener('click', () => { const b = active(); if (!b) return; const t = prompt('Column name:'); if (t && t.trim()) { addColumn(b, t.trim()); save(); render(); } });
    $('#search').addEventListener('input', e => { query = e.target.value; render(); });
    $('#priorityFilter').addEventListener('change', e => { priorityFilter = e.target.value; render(); });
    $('#exportBtn').addEventListener('click', () => {
      const b = active(); if (!b) return alert('No board to export.');
      const blob = new Blob([serializeBoard(b)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
      a.download = b.name.replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').toLowerCase() + '-board.json';
      a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 500);
    });
    $('#importBtn').addEventListener('click', () => $('#importFile').click());
    $('#importFile').addEventListener('change', e => {
      const f = e.target.files[0]; if (!f) return;
      f.text().then(txt => { const b = parseBoard(txt);
        if (!b) { alert('That file is not a valid FlowBoard board JSON.'); return; }
        b.id = uid('board'); state.boards.push(b); state.activeBoardId = b.id; save(); render();
        alert('Imported board "' + b.name + '".'); }).catch(() => alert('Could not read that file.'));
      e.target.value = '';
    });
    $('#resetDemo').addEventListener('click', () => { if (confirm('Replace ALL data with the demo board?')) { state = createDemoState(); save(); render(); } });
    $('#modalClose').addEventListener('click', closeModal);
    $('#modalCancel').addEventListener('click', closeModal);
    $('#modal').addEventListener('click', e => { if (e.target === $('#modal')) closeModal(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
    $('#cardForm').addEventListener('submit', e => {
      e.preventDefault(); const b = active(); if (!b || !editing) return;
      const data = { title: $('#fTitle').value, description: $('#fDesc').value, dueDate: $('#fDue').value,
        priority: $('#fPriority').value, labels: $('#fLabels').value };
      if (editing.cardId) updateCard(b, editing.cardId, data); else addCard(b, editing.columnId, data);
      save(); closeModal(); render();
    });
  });
}
