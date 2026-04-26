/* BeeFreer — core editor  (part 1: state, utilities, palette) */
'use strict';

/* ── State ─────────────────────────────────────────────── */
let doc = newDoc();
let selectedId = null;          // block id or row id
let selectedType = null;        // 'block' | 'row'
let undoStack = [];
let redoStack = [];
let dragPayload = null;         // what is being dragged

function newDoc() {
  return {
    name: 'Untitled email',
    settings: {
      width: 600,
      backgroundColor: '#f3f4f6',
      contentBackgroundColor: '#ffffff',
      fontFamily: 'Arial, Helvetica, sans-serif',
      linkColor: '#1a82e2',
      preheader: ''
    },
    rows: []
  };
}

function uid() {
  return Math.random().toString(36).slice(2, 9);
}

function clone(x) {
  return JSON.parse(JSON.stringify(x));
}

function pad(t, r, b, l) {
  return { top: t || 0, right: r || 0, bottom: b || 0, left: l || 0 };
}

function padCss(p) {
  if (!p) return '0px 0px 0px 0px';
  return `${p.top||0}px ${p.right||0}px ${p.bottom||0}px ${p.left||0}px`;
}

/* ── Block defaults ────────────────────────────────────── */
const BLOCK_DEFAULTS = {
  title:    () => ({ text: 'Your headline here', level: 'h2', align: 'center', color: '#111827', fontSize: 28, fontWeight: 700, fontFamily: '', lineHeight: 1.2, letterSpacing: 0, padding: pad(10,24,10,24) }),
  paragraph:() => ({ html: 'Your text goes here. Edit it to personalize your message.', align: 'left', color: '#374151', fontSize: 15, fontFamily: '', lineHeight: 1.6, padding: pad(8,24,8,24) }),
  image:    () => ({ src: '', alt: '', link: '', width: 100, widthUnit: '%', align: 'center', borderRadius: 0, padding: pad(10,0,10,0) }),
  button:   () => ({ text: 'Click here', link: '', align: 'center', backgroundColor: '#1a82e2', color: '#ffffff', paddingX: 24, paddingY: 12, borderRadius: 6, fontSize: 15, fontWeight: 700, fontFamily: '', fullWidth: false, padding: pad(10,24,10,24) }),
  divider:  () => ({ color: '#e5e7eb', height: 1, width: 80, align: 'center', padding: pad(12,24,12,24) }),
  spacer:   () => ({ height: 32 }),
  html:     () => ({ code: '<p style="text-align:center;font-family:Arial;color:#374151;">Custom HTML block</p>' }),
  social:   () => ({ networks: [{ type:'facebook',url:'' },{ type:'twitter',url:'' },{ type:'instagram',url:'' }], align:'center', iconSize:32, iconStyle:'circle', padding: pad(10,24,10,24) }),
  menu:     () => ({ items:[{ label:'Home',link:'#' },{ label:'About',link:'#' },{ label:'Contact',link:'#' }], align:'center', color:'#374151', fontSize:14, fontFamily:'', separator:'·', padding: pad(10,24,10,24) }),
  video:    () => ({ thumbnail:'', link:'', title:'Watch video', padding: pad(10,24,10,24) })
};

function makeBlock(type, content) {
  return { id: 'blk_' + uid(), type, content: { ...BLOCK_DEFAULTS[type](), ...content } };
}

function makeCol(weight) {
  return { weight, backgroundColor: 'transparent', padding: pad(0,0,0,0), verticalAlign: 'top', blocks: [] };
}

function makeRow(colWeights) {
  return {
    id: 'row_' + uid(),
    backgroundColor: 'transparent',
    contentBackgroundColor: 'transparent',
    padding: pad(0,0,0,0),
    columns: colWeights.map(makeCol)
  };
}

/* ── Row layouts offered in the sidebar ───────────────── */
const ROW_LAYOUTS = [
  { label: '1 column',    cols: [12],        vis: [12] },
  { label: '2 columns',   cols: [6,6],       vis: [6,6] },
  { label: '3 columns',   cols: [4,4,4],     vis: [4,4,4] },
  { label: '4 columns',   cols: [3,3,3,3],   vis: [3,3,3,3] },
  { label: '1:2',         cols: [4,8],       vis: [4,8] },
  { label: '2:1',         cols: [8,4],       vis: [8,4] },
  { label: '1:3',         cols: [3,9],       vis: [3,9] },
  { label: '3:1',         cols: [9,3],       vis: [9,3] },
];

/* ── Content block palette ─────────────────────────────── */
const CONTENT_TILES = [
  { type:'title',     label:'Title',     icon:'<svg viewBox="0 0 24 24" width="24" height="24"><path fill="currentColor" d="M5 4v3h5.5v12h3V7H19V4z"/></svg>' },
  { type:'paragraph', label:'Text',      icon:'<svg viewBox="0 0 24 24" width="24" height="24"><path fill="currentColor" d="M4 6h16v2H4zm0 5h16v2H4zm0 5h10v2H4z"/></svg>' },
  { type:'image',     label:'Image',     icon:'<svg viewBox="0 0 24 24" width="24" height="24"><path fill="currentColor" d="M21 19V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5z"/></svg>' },
  { type:'button',    label:'Button',    icon:'<svg viewBox="0 0 24 24" width="24" height="24"><path fill="currentColor" d="M19 6H5a3 3 0 0 0-3 3v6a3 3 0 0 0 3 3h14a3 3 0 0 0 3-3V9a3 3 0 0 0-3-3zm-7 8a3 3 0 1 1 0-6 3 3 0 0 1 0 6z"/></svg>' },
  { type:'divider',   label:'Divider',   icon:'<svg viewBox="0 0 24 24" width="24" height="24"><path fill="currentColor" d="M3 11h18v2H3z"/></svg>' },
  { type:'spacer',    label:'Spacer',    icon:'<svg viewBox="0 0 24 24" width="24" height="24"><path fill="currentColor" d="M8 18h3v3h2v-3h3l-4-4-4 4zm8-12h-3V3h-2v3H8l4 4 4-4zM4 11v2h16v-2H4z"/></svg>' },
  { type:'html',      label:'HTML',      icon:'<svg viewBox="0 0 24 24" width="24" height="24"><path fill="currentColor" d="M9.4 16.6 4.8 12l4.6-4.6L8 6l-6 6 6 6zm5.2 0 4.6-4.6-4.6-4.6L16 6l6 6-6 6z"/></svg>' },
  { type:'social',    label:'Social',    icon:'<svg viewBox="0 0 24 24" width="24" height="24"><path fill="currentColor" d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92 1.61 0 2.92-1.31 2.92-2.92s-1.31-2.92-2.92-2.92z"/></svg>' },
  { type:'menu',      label:'Menu',      icon:'<svg viewBox="0 0 24 24" width="24" height="24"><path fill="currentColor" d="M3 18h18v-2H3zm0-5h18v-2H3zm0-7v2h18V6z"/></svg>' },
  { type:'video',     label:'Video',     icon:'<svg viewBox="0 0 24 24" width="24" height="24"><path fill="currentColor" d="M17 10.5V7a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3.5l4 4v-11l-4 4z"/></svg>' },
];

/* ── Palette boot ──────────────────────────────────────── */
function buildPalette() {
  const cp = document.getElementById('contentPalette');
  cp.innerHTML = CONTENT_TILES.map(t => `
    <div class="tile" draggable="true" data-tile="${t.type}" title="Drag to add ${t.label}">
      ${t.icon}<span>${t.label}</span>
    </div>`).join('');

  const rp = document.getElementById('rowsPalette');
  rp.innerHTML = ROW_LAYOUTS.map((l, i) => {
    const cols = l.vis.map(w => `<div style="grid-column:span ${w}"></div>`).join('');
    const gridCols = l.vis.map(() => '1fr').join(' ');
    return `<div class="row-tile" draggable="true" data-row-layout="${i}" title="${l.label}">
      <div class="row-vis" style="grid-template-columns:${gridCols}">${cols}</div>
      <div class="row-label">${l.label}</div>
    </div>`;
  }).join('');

  cp.querySelectorAll('.tile').forEach(el => {
    el.addEventListener('dragstart', e => {
      dragPayload = { kind: 'tile', blockType: el.dataset.tile };
      e.dataTransfer.effectAllowed = 'copy';
      el.classList.add('dragging');
    });
    el.addEventListener('dragend', () => el.classList.remove('dragging'));
  });

  rp.querySelectorAll('.row-tile').forEach(el => {
    el.addEventListener('dragstart', e => {
      const layout = ROW_LAYOUTS[+el.dataset.rowLayout];
      dragPayload = { kind: 'row-tile', cols: layout.cols };
      e.dataTransfer.effectAllowed = 'copy';
    });
  });
}

/* ── General settings panel ────────────────────────────── */
function buildSettingsPanel() {
  const el = document.getElementById('generalSettings');
  el.innerHTML = `
    <div class="group">
      <h5>Preheader text</h5>
      <label class="field"><input type="text" id="gs-preheader" placeholder="Short preview text…" /></label>
    </div>
    <div class="group">
      <h5>Email width</h5>
      <label class="field"><input type="number" id="gs-width" min="320" max="900" step="10" /></label>
    </div>
    <div class="group">
      <h5>Background color</h5>
      <label class="field">
        <div class="color-row">
          <input type="color" id="gs-bg-color" />
          <input type="text" id="gs-bg-hex" maxlength="9" />
        </div>
      </label>
    </div>
    <div class="group">
      <h5>Content background</h5>
      <label class="field">
        <div class="color-row">
          <input type="color" id="gs-content-bg-color" />
          <input type="text" id="gs-content-bg-hex" maxlength="9" />
        </div>
      </label>
    </div>
    <div class="group">
      <h5>Default font</h5>
      <label class="field">
        <select id="gs-font">
          <option value="Arial, Helvetica, sans-serif">Arial</option>
          <option value="'Trebuchet MS', sans-serif">Trebuchet MS</option>
          <option value="Georgia, serif">Georgia</option>
          <option value="'Times New Roman', serif">Times New Roman</option>
          <option value="'Courier New', monospace">Courier New</option>
          <option value="Verdana, sans-serif">Verdana</option>
          <option value="Tahoma, sans-serif">Tahoma</option>
        </select>
      </label>
    </div>
    <div class="group">
      <h5>Link color</h5>
      <label class="field">
        <div class="color-row">
          <input type="color" id="gs-link-color" />
          <input type="text" id="gs-link-hex" maxlength="9" />
        </div>
      </label>
    </div>`;

  syncSettingsFields();

  function bindSetting(colorId, hexId, key) {
    const c = el.querySelector(`#${colorId}`);
    const h = el.querySelector(`#${hexId}`);
    c.addEventListener('input', () => { doc.settings[key] = c.value; h.value = c.value; saveUndo(); applyCanvasBg(); });
    h.addEventListener('change', () => { doc.settings[key] = h.value; c.value = h.value; saveUndo(); applyCanvasBg(); });
  }
  bindSetting('gs-bg-color','gs-bg-hex','backgroundColor');
  bindSetting('gs-content-bg-color','gs-content-bg-hex','contentBackgroundColor');
  bindSetting('gs-link-color','gs-link-hex','linkColor');

  el.querySelector('#gs-preheader').addEventListener('change', e => { doc.settings.preheader = e.target.value; saveUndo(); });
  el.querySelector('#gs-width').addEventListener('change', e => { doc.settings.width = +e.target.value; saveUndo(); applyCanvasBg(); });
  el.querySelector('#gs-font').addEventListener('change', e => { doc.settings.fontFamily = e.target.value; saveUndo(); });
}

function syncSettingsFields() {
  const s = doc.settings;
  const q = id => document.getElementById(id);
  q('gs-preheader').value = s.preheader || '';
  q('gs-width').value = s.width;
  q('gs-bg-color').value = s.backgroundColor;
  q('gs-bg-hex').value = s.backgroundColor;
  q('gs-content-bg-color').value = s.contentBackgroundColor;
  q('gs-content-bg-hex').value = s.contentBackgroundColor;
  q('gs-link-color').value = s.linkColor;
  q('gs-link-hex').value = s.linkColor;
  q('gs-font').value = s.fontFamily;
}

function applyCanvasBg() {
  const wrap = document.getElementById('canvasWrap');
  const canvas = document.getElementById('canvas');
  wrap.style.background = doc.settings.backgroundColor;
  canvas.style.width = doc.settings.width + 'px';
  canvas.style.background = doc.settings.contentBackgroundColor;
}

/* ── Canvas rendering ──────────────────────────────────── */
function renderDoc() {
  const canvas = document.getElementById('canvas');
  const hint = document.getElementById('canvasHint');
  canvas.innerHTML = '';
  if (!doc.rows.length) { hint && (hint.style.display = ''); return; }
  hint && (hint.style.display = 'none');

  doc.rows.forEach((row, ri) => {
    canvas.appendChild(makeRowDropZone(ri));
    canvas.appendChild(renderRow(row, ri));
  });
  canvas.appendChild(makeRowDropZone(doc.rows.length));
  reattachBlockDrag();
}

function renderRow(row, ri) {
  const el = document.createElement('div');
  el.className = 'b-row' + (selectedId === row.id && selectedType === 'row' ? ' selected' : '');
  el.dataset.rowId = row.id;
  el.style.background = row.backgroundColor === 'transparent' ? '' : row.backgroundColor;
  el.style.padding = padCss(row.padding);

  // toolbar
  el.insertAdjacentHTML('afterbegin', `
    <div class="block-toolbar">
      <span class="label">Row</span>
      <button data-action="row-up" title="Move up">↑</button>
      <button data-action="row-down" title="Move down">↓</button>
      <button data-action="row-dupe" title="Duplicate">⎘</button>
      <button data-action="row-del" title="Delete">✕</button>
    </div>`);

  const inner = document.createElement('div');
  inner.className = 'b-row-inner';
  inner.style.background = row.contentBackgroundColor === 'transparent' ? '' : row.contentBackgroundColor;
  inner.style.display = 'flex';
  inner.style.alignItems = 'stretch';

  row.columns.forEach((col, ci) => {
    inner.appendChild(renderCol(col, row.id, ci));
  });
  el.appendChild(inner);

  el.addEventListener('click', e => {
    if (e.target.closest('[data-action]')) return;
    selectRow(row.id);
    e.stopPropagation();
  });
  el.querySelectorAll('[data-action]').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      handleRowAction(btn.dataset.action, row.id, ri);
    });
  });
  return el;
}

function renderCol(col, rowId, ci) {
  const el = document.createElement('div');
  el.className = 'b-col';
  el.dataset.rowId = rowId;
  el.dataset.colIdx = ci;
  el.style.flex = `${col.weight} 1 0`;
  el.style.background = col.backgroundColor === 'transparent' ? '' : col.backgroundColor;
  el.style.verticalAlign = col.verticalAlign || 'top';

  const inner = document.createElement('div');
  inner.className = 'b-col-inner';
  inner.style.padding = padCss(col.padding);
  if (!col.blocks.length) el.classList.add('empty');

  col.blocks.forEach((blk, bi) => {
    inner.appendChild(makeBlockDropZone(rowId, ci, bi));
    inner.appendChild(renderBlock(blk, rowId, ci));
  });
  inner.appendChild(makeBlockDropZone(rowId, ci, col.blocks.length));
  el.appendChild(inner);

  // col is a drop target for tiles
  el.addEventListener('dragover', e => {
    if (!dragPayload || dragPayload.kind === 'row-tile') return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    el.classList.add('col-drop');
  });
  el.addEventListener('dragleave', () => el.classList.remove('col-drop'));
  el.addEventListener('drop', e => {
    e.preventDefault();
    el.classList.remove('col-drop');
    if (!dragPayload) return;
    const row = findRow(rowId);
    if (!row) return;
    saveUndo();
    if (dragPayload.kind === 'tile') {
      row.columns[ci].blocks.push(makeBlock(dragPayload.blockType));
    } else if (dragPayload.kind === 'block') {
      const { blockId, srcRowId, srcColIdx } = dragPayload;
      const blk = removeBlock(blockId, srcRowId, srcColIdx);
      if (blk) row.columns[ci].blocks.push(blk);
    }
    dragPayload = null;
    renderDoc();
  });
  return el;
}

function renderBlock(blk, rowId, ci) {
  const el = document.createElement('div');
  el.className = 'b-block' + (selectedId === blk.id && selectedType === 'block' ? ' selected' : '');
  el.dataset.blockId = blk.id;
  el.dataset.rowId = rowId;
  el.dataset.colIdx = ci;
  el.draggable = true;

  el.insertAdjacentHTML('afterbegin', `
    <div class="block-toolbar">
      <span class="label">${blk.type}</span>
      <button data-action="blk-up" title="Move up">↑</button>
      <button data-action="blk-down" title="Move down">↓</button>
      <button data-action="blk-dupe" title="Duplicate">⎘</button>
      <button data-action="blk-del" title="Delete">✕</button>
    </div>`);

  const content = document.createElement('div');
  content.className = 'b-content';
  content.innerHTML = renderBlockContent(blk);
  el.appendChild(content);

  el.addEventListener('click', e => {
    if (e.target.closest('[data-action]')) return;
    selectBlock(blk.id);
    e.stopPropagation();
  });
  el.querySelectorAll('[data-action]').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      handleBlockAction(btn.dataset.action, blk.id, rowId, ci);
    });
  });

  // inline editing
  attachInlineEdit(el, blk, rowId, ci);
  return el;
}

/* ── Block content renderers (visual, not export) ──────── */
function renderBlockContent(blk) {
  const c = blk.content;
  const p = c.padding || null;
  const pStyle = p ? `padding:${padCss(p)};` : '';

  switch (blk.type) {
    case 'title': {
      const ff = c.fontFamily ? `font-family:${c.fontFamily};` : '';
      return `<${c.level} style="${pStyle}font-size:${c.fontSize}px;font-weight:${c.fontWeight};color:${c.color};text-align:${c.align};line-height:${c.lineHeight};letter-spacing:${c.letterSpacing}px;margin:0;${ff}" data-editable="text">${c.text}</${c.level}>`;
    }
    case 'paragraph': {
      const ff = c.fontFamily ? `font-family:${c.fontFamily};` : '';
      return `<div style="${pStyle}font-size:${c.fontSize}px;color:${c.color};text-align:${c.align};line-height:${c.lineHeight};${ff}" data-editable="html">${c.html}</div>`;
    }
    case 'image': {
      const wStyle = c.widthUnit === '%' ? `width:${c.width}%;max-width:100%` : `width:${c.width}px;max-width:100%`;
      const img = `<img src="${c.src || 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22600%22 height=%22200%22%3E%3Crect width=%22600%22 height=%22200%22 fill=%22%23e5e7eb%22/%3E%3Ctext x=%22300%22 y=%22110%22 font-size=%2220%22 text-anchor=%22middle%22 fill=%22%236b7280%22%3EClick to add image%3C/text%3E%3C/svg%3E'}" alt="${c.alt}" style="${wStyle};display:block;border-radius:${c.borderRadius||0}px;" />`;
      return `<div style="${pStyle}text-align:${c.align};">${c.link ? `<a href="${c.link}" style="display:inline-block;">${img}</a>` : img}</div>`;
    }
    case 'button': {
      const ff = c.fontFamily ? `font-family:${c.fontFamily};` : '';
      const w = c.fullWidth ? 'width:100%;' : '';
      return `<div style="${pStyle}text-align:${c.align};">
        <a href="${c.link||'#'}" style="display:inline-block;${w}background:${c.backgroundColor};color:${c.color};font-size:${c.fontSize}px;font-weight:${c.fontWeight};padding:${c.paddingY}px ${c.paddingX}px;border-radius:${c.borderRadius}px;text-decoration:none;${ff}" data-editable="text">${c.text}</a>
      </div>`;
    }
    case 'divider': {
      const ml = c.align === 'left' ? '0' : c.align === 'right' ? 'auto' : 'auto';
      const mr = c.align === 'right' ? '0' : c.align === 'left' ? 'auto' : 'auto';
      return `<div style="${pStyle}"><hr style="border:none;border-top:${c.height}px solid ${c.color};width:${c.width}%;margin:0 ${mr} 0 ${ml};" /></div>`;
    }
    case 'spacer':
      return `<div style="height:${c.height}px;font-size:1px;line-height:1px;">&nbsp;</div>`;
    case 'html':
      return `<div class="html-block">${c.code}</div>`;
    case 'social': {
      const icons = c.networks.map(n => socialIcon(n, c.iconSize, c.iconStyle)).join('');
      return `<div style="${pStyle}text-align:${c.align};">${icons}</div>`;
    }
    case 'menu': {
      const items = c.items.map((it, i) => {
        const ff = c.fontFamily ? `font-family:${c.fontFamily};` : '';
        const sep = i < c.items.length - 1 ? `<span style="color:#9ca3af;margin:0 8px;">${c.separator}</span>` : '';
        return `<a href="${it.link}" style="color:${c.color};font-size:${c.fontSize}px;text-decoration:none;${ff}">${it.label}</a>${sep}`;
      }).join('');
      return `<div style="${pStyle}text-align:${c.align};">${items}</div>`;
    }
    case 'video': {
      const thumb = c.thumbnail || 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22600%22 height=%22340%22%3E%3Crect width=%22600%22 height=%22340%22 fill=%22%23111827%22/%3E%3Ccircle cx=%22300%22 cy=%22170%22 r=%2250%22 fill=%22rgba(255,255,255,0.2)%22/%3E%3Cpolygon points=%22285,145 285,195 335,170%22 fill=%22white%22/%3E%3Ctext x=%22300%22 y=%22240%22 font-size=%2216%22 text-anchor=%22middle%22 fill=%22%239ca3af%22%3EAdd video thumbnail%3C/text%3E%3C/svg%3E';
      return `<div style="${pStyle}text-align:center;"><a href="${c.link||'#'}"><img src="${thumb}" alt="${c.title||'Video'}" style="max-width:100%;display:block;margin:0 auto;" /></a></div>`;
    }
    default: return '<div>Unknown block</div>';
  }
}

function socialIcon(n, size, style) {
  const colors = { facebook:'#1877f2', twitter:'#1da1f2', instagram:'#e1306c', linkedin:'#0a66c2', youtube:'#ff0000', pinterest:'#e60023', tiktok:'#000000', whatsapp:'#25d366' };
  const bg = colors[n.type] || '#374151';
  const radius = style === 'circle' ? '50%' : style === 'rounded' ? '6px' : '0';
  const letter = n.type[0].toUpperCase();
  const href = n.url || '#';
  return `<a href="${href}" style="display:inline-block;margin:0 4px;"><span style="display:inline-flex;align-items:center;justify-content:center;width:${size}px;height:${size}px;border-radius:${radius};background:${bg};color:#fff;font-size:${Math.round(size*0.44)}px;font-weight:700;font-family:Arial;text-decoration:none;">${letter}</span></a>`;
}

/* ── Drop zones between rows / blocks ──────────────────── */
function makeRowDropZone(idx) {
  const el = document.createElement('div');
  el.className = 'drop-zone';
  el.dataset.dropRow = idx;
  el.addEventListener('dragover', e => {
    if (!dragPayload || dragPayload.kind === 'tile') return;
    e.preventDefault();
    el.classList.add('active');
  });
  el.addEventListener('dragleave', () => el.classList.remove('active'));
  el.addEventListener('drop', e => {
    e.preventDefault();
    el.classList.remove('active');
    if (!dragPayload) return;
    saveUndo();
    if (dragPayload.kind === 'row-tile') {
      doc.rows.splice(idx, 0, makeRow(dragPayload.cols));
    } else if (dragPayload.kind === 'row') {
      const { rowId } = dragPayload;
      const ri = doc.rows.findIndex(r => r.id === rowId);
      if (ri === -1) return;
      const [moved] = doc.rows.splice(ri, 1);
      const newIdx = idx > ri ? idx - 1 : idx;
      doc.rows.splice(newIdx, 0, moved);
    } else if (dragPayload.kind === 'tile') {
      const newRow = makeRow([12]);
      newRow.columns[0].blocks.push(makeBlock(dragPayload.blockType));
      doc.rows.splice(idx, 0, newRow);
    }
    dragPayload = null;
    renderDoc();
  });
  return el;
}

function makeBlockDropZone(rowId, ci, bi) {
  const el = document.createElement('div');
  el.className = 'drop-zone';
  el.dataset.dropBlock = bi;
  el.addEventListener('dragover', e => {
    if (!dragPayload || dragPayload.kind === 'row-tile' || dragPayload.kind === 'row') return;
    e.preventDefault();
    el.classList.add('active');
  });
  el.addEventListener('dragleave', () => el.classList.remove('active'));
  el.addEventListener('drop', e => {
    e.preventDefault();
    el.classList.remove('active');
    if (!dragPayload) return;
    const row = findRow(rowId);
    if (!row) return;
    saveUndo();
    if (dragPayload.kind === 'tile') {
      row.columns[ci].blocks.splice(bi, 0, makeBlock(dragPayload.blockType));
    } else if (dragPayload.kind === 'block') {
      const { blockId, srcRowId, srcColIdx } = dragPayload;
      const blk = removeBlock(blockId, srcRowId, srcColIdx);
      if (blk) {
        const tRow = findRow(rowId);
        const insertAt = (srcRowId === rowId && srcColIdx === ci && bi > 0) ? bi - 1 : bi;
        tRow.columns[ci].blocks.splice(insertAt, 0, blk);
      }
    }
    dragPayload = null;
    renderDoc();
  });
  return el;
}

function reattachBlockDrag() {
  document.querySelectorAll('.b-block').forEach(el => {
    el.addEventListener('dragstart', e => {
      dragPayload = { kind: 'block', blockId: el.dataset.blockId, srcRowId: el.dataset.rowId, srcColIdx: +el.dataset.colIdx };
      e.dataTransfer.effectAllowed = 'move';
    });
  });
  document.querySelectorAll('.b-row').forEach(el => {
    el.addEventListener('dragstart', e => {
      if (e.target !== el) return;
      dragPayload = { kind: 'row', rowId: el.dataset.rowId };
      e.dataTransfer.effectAllowed = 'move';
    });
  });
}

/* ── Model helpers ─────────────────────────────────────── */
function findRow(rowId) {
  return doc.rows.find(r => r.id === rowId) || null;
}

function findBlock(blockId) {
  for (const row of doc.rows) {
    for (const col of row.columns) {
      const blk = col.blocks.find(b => b.id === blockId);
      if (blk) return { blk, row, col };
    }
  }
  return null;
}

function removeBlock(blockId, rowId, colIdx) {
  const row = findRow(rowId);
  if (!row) return null;
  const col = row.columns[colIdx];
  if (!col) return null;
  const idx = col.blocks.findIndex(b => b.id === blockId);
  if (idx === -1) return null;
  return col.blocks.splice(idx, 1)[0];
}

/* ── Selection ─────────────────────────────────────────── */
function selectBlock(id) {
  selectedId = id;
  selectedType = 'block';
  renderDoc();
  renderProps();
  openPropsPanel();
}

function selectRow(id) {
  selectedId = id;
  selectedType = 'row';
  renderDoc();
  renderProps();
  openPropsPanel();
}

function deselect() {
  selectedId = null;
  selectedType = null;
  renderDoc();
  document.getElementById('propsBody').innerHTML = '<p class="muted">Select a block to edit its properties.</p>';
  document.getElementById('propsTitle').textContent = 'Settings';
}

function openPropsPanel() {
  // panel is always visible on wide screens; nothing to do
}

/* ── Inline editing ────────────────────────────────────── */
function attachInlineEdit(el, blk, rowId, ci) {
  if (blk.type === 'title') {
    const target = el.querySelector('[data-editable="text"]');
    if (!target) return;
    target.contentEditable = 'true';
    target.addEventListener('focus', () => selectBlock(blk.id));
    target.addEventListener('input', () => {
      blk.content.text = target.textContent;
    });
    target.addEventListener('blur', () => saveUndo());
    target.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); target.blur(); } });
  } else if (blk.type === 'paragraph') {
    const target = el.querySelector('[data-editable="html"]');
    if (!target) return;
    target.contentEditable = 'true';
    target.addEventListener('focus', () => selectBlock(blk.id));
    target.addEventListener('input', () => { blk.content.html = target.innerHTML; });
    target.addEventListener('blur', () => saveUndo());
  } else if (blk.type === 'button') {
    const target = el.querySelector('[data-editable="text"]');
    if (!target) return;
    target.contentEditable = 'true';
    target.addEventListener('focus', () => selectBlock(blk.id));
    target.addEventListener('input', () => { blk.content.text = target.textContent; });
    target.addEventListener('blur', () => saveUndo());
    target.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); target.blur(); } });
  } else if (blk.type === 'image') {
    el.querySelector('img')?.addEventListener('dblclick', e => {
      e.stopPropagation();
      openImagePicker(url => {
        blk.content.src = url;
        saveUndo();
        renderDoc();
        selectBlock(blk.id);
      });
    });
  }
}

/* ── Row / block actions ───────────────────────────────── */
function handleRowAction(action, rowId, ri) {
  saveUndo();
  if (action === 'row-up') {
    if (ri > 0) { const t = doc.rows[ri]; doc.rows[ri] = doc.rows[ri-1]; doc.rows[ri-1] = t; }
  } else if (action === 'row-down') {
    if (ri < doc.rows.length - 1) { const t = doc.rows[ri]; doc.rows[ri] = doc.rows[ri+1]; doc.rows[ri+1] = t; }
  } else if (action === 'row-dupe') {
    const newRow = clone(doc.rows[ri]);
    newRow.id = 'row_' + uid();
    newRow.columns.forEach(c => c.blocks.forEach(b => b.id = 'blk_' + uid()));
    doc.rows.splice(ri + 1, 0, newRow);
  } else if (action === 'row-del') {
    doc.rows.splice(ri, 1);
    if (selectedId === rowId) deselect();
  }
  renderDoc();
}

function handleBlockAction(action, blockId, rowId, ci) {
  const row = findRow(rowId);
  if (!row) return;
  const col = row.columns[ci];
  const bi = col.blocks.findIndex(b => b.id === blockId);
  if (bi === -1) return;
  saveUndo();
  if (action === 'blk-up') {
    if (bi > 0) { const t = col.blocks[bi]; col.blocks[bi] = col.blocks[bi-1]; col.blocks[bi-1] = t; }
  } else if (action === 'blk-down') {
    if (bi < col.blocks.length - 1) { const t = col.blocks[bi]; col.blocks[bi] = col.blocks[bi+1]; col.blocks[bi+1] = t; }
  } else if (action === 'blk-dupe') {
    const nb = clone(col.blocks[bi]); nb.id = 'blk_' + uid();
    col.blocks.splice(bi + 1, 0, nb);
    selectedId = nb.id;
  } else if (action === 'blk-del') {
    col.blocks.splice(bi, 1);
    if (selectedId === blockId) deselect();
  }
  renderDoc();
}

/* ── Undo / Redo ───────────────────────────────────────── */
function saveUndo() {
  undoStack.push(clone(doc));
  if (undoStack.length > 50) undoStack.shift();
  redoStack = [];
  updateUndoButtons();
  saveToStorage();
}

function undo() {
  if (!undoStack.length) return;
  redoStack.push(clone(doc));
  doc = undoStack.pop();
  selectedId = null; selectedType = null;
  updateUndoButtons();
  renderDoc();
  syncSettingsFields();
  applyCanvasBg();
  document.getElementById('emailName').value = doc.name;
}

function redo() {
  if (!redoStack.length) return;
  undoStack.push(clone(doc));
  doc = redoStack.pop();
  selectedId = null; selectedType = null;
  updateUndoButtons();
  renderDoc();
  syncSettingsFields();
  applyCanvasBg();
  document.getElementById('emailName').value = doc.name;
}

function updateUndoButtons() {
  document.getElementById('btnUndo').disabled = !undoStack.length;
  document.getElementById('btnRedo').disabled = !redoStack.length;
}

/* ── Properties panel ──────────────────────────────────── */
function renderProps() {
  const body = document.getElementById('propsBody');
  const title = document.getElementById('propsTitle');
  if (!selectedId) { body.innerHTML = '<p class="muted">Select a block to edit its properties.</p>'; title.textContent = 'Settings'; return; }

  if (selectedType === 'row') {
    const row = findRow(selectedId);
    if (!row) return;
    title.textContent = 'Row';
    body.innerHTML = propsRow(row);
    bindRowProps(row);
    return;
  }

  const found = findBlock(selectedId);
  if (!found) return;
  const { blk } = found;
  title.textContent = blk.type[0].toUpperCase() + blk.type.slice(1);

  switch (blk.type) {
    case 'title':     body.innerHTML = propsTitleBlock(blk); bindTitleProps(blk); break;
    case 'paragraph': body.innerHTML = propsParagraphBlock(blk); bindParaProps(blk); break;
    case 'image':     body.innerHTML = propsImageBlock(blk); bindImageProps(blk); break;
    case 'button':    body.innerHTML = propsButtonBlock(blk); bindButtonProps(blk); break;
    case 'divider':   body.innerHTML = propsDividerBlock(blk); bindDividerProps(blk); break;
    case 'spacer':    body.innerHTML = propsSpacerBlock(blk); bindSpacerProps(blk); break;
    case 'html':      body.innerHTML = propsHtmlBlock(blk); bindHtmlProps(blk); break;
    case 'social':    body.innerHTML = propsSocialBlock(blk); bindSocialProps(blk); break;
    case 'menu':      body.innerHTML = propsMenuBlock(blk); bindMenuProps(blk); break;
    case 'video':     body.innerHTML = propsVideoBlock(blk); bindVideoProps(blk); break;
    default: body.innerHTML = '<p class="muted">No editable properties.</p>';
  }
}

/* shared helpers */
function paddingFields(prefix, p) {
  return `<div class="group"><h5>Padding (px)</h5>
    <div class="field-row four">
      <label class="field"><span>Top</span><input type="number" class="p-top" data-prefix="${prefix}" value="${p.top}" min="0" max="200" /></label>
      <label class="field"><span>Right</span><input type="number" class="p-right" data-prefix="${prefix}" value="${p.right}" min="0" max="200" /></label>
      <label class="field"><span>Bottom</span><input type="number" class="p-bottom" data-prefix="${prefix}" value="${p.bottom}" min="0" max="200" /></label>
      <label class="field"><span>Left</span><input type="number" class="p-left" data-prefix="${prefix}" value="${p.left}" min="0" max="200" /></label>
    </div></div>`;
}

function bindPadding(container, padObj, afterChange) {
  ['top','right','bottom','left'].forEach(side => {
    container.querySelector(`.p-${side}`)?.addEventListener('input', e => {
      padObj[side] = +e.target.value;
      afterChange();
    });
  });
}

function colorField(label, colorId, hexId, val) {
  return `<label class="field"><span>${label}</span><div class="color-row"><input type="color" id="${colorId}" value="${val}" /><input type="text" id="${hexId}" value="${val}" maxlength="9" /></div></label>`;
}

function bindColor(container, colorId, hexId, setter) {
  const c = container.querySelector(`#${colorId}`);
  const h = container.querySelector(`#${hexId}`);
  if (!c || !h) return;
  c.addEventListener('input', () => { h.value = c.value; setter(c.value); });
  h.addEventListener('change', () => { c.value = h.value; setter(h.value); });
}

function fontSizeField(val) {
  return `<label class="field"><span>Font size (px)</span><input type="number" id="prop-font-size" value="${val}" min="8" max="120" /></label>`;
}

function fontFamilyField(val) {
  return `<label class="field"><span>Font family</span><select id="prop-font-family">
    <option value="">— Use email default —</option>
    <option value="Arial, Helvetica, sans-serif">Arial</option>
    <option value="'Trebuchet MS', sans-serif">Trebuchet MS</option>
    <option value="Georgia, serif">Georgia</option>
    <option value="'Times New Roman', serif">Times New Roman</option>
    <option value="Verdana, sans-serif">Verdana</option>
    <option value="Tahoma, sans-serif">Tahoma</option>
    <option value="'Courier New', monospace">Courier New</option>
  </select></label>`;
}

function alignField(val) {
  return `<label class="field"><span>Alignment</span>
    <div class="seg" id="prop-align">
      <button data-val="left" class="${val==='left'?'active':''}">Left</button>
      <button data-val="center" class="${val==='center'?'active':''}">Center</button>
      <button data-val="right" class="${val==='right'?'active':''}">Right</button>
    </div></label>`;
}

function bindAlign(container, setter) {
  container.querySelectorAll('#prop-align button').forEach(btn => {
    btn.addEventListener('click', () => {
      container.querySelectorAll('#prop-align button').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      setter(btn.dataset.val);
    });
  });
}

function quickUpdate(blk) { const f = findBlock(blk.id); if (!f) return; const el = document.querySelector(`[data-block-id="${blk.id}"] .b-content`); if (el) el.innerHTML = renderBlockContent(blk); }

/* ── Title ─────────────────────────────────────────────── */
function propsTitleBlock(blk) {
  const c = blk.content;
  return `<div class="group">
    ${alignField(c.align)}
    <label class="field"><span>Heading level</span><select id="prop-level"><option value="h1" ${c.level==='h1'?'selected':''}>H1</option><option value="h2" ${c.level==='h2'?'selected':''}>H2</option><option value="h3" ${c.level==='h3'?'selected':''}>H3</option></select></label>
    ${fontSizeField(c.fontSize)}
    ${fontFamilyField(c.fontFamily)}
    <div class="field-row">
      <label class="field"><span>Font weight</span><select id="prop-font-weight"><option value="400" ${c.fontWeight==400?'selected':''}>Normal</option><option value="700" ${c.fontWeight==700?'selected':''}>Bold</option><option value="800" ${c.fontWeight==800?'selected':''}>Extra bold</option></select></label>
      <label class="field"><span>Line height</span><input type="number" id="prop-lh" value="${c.lineHeight}" min="1" max="3" step="0.1" /></label>
    </div>
    <label class="field"><span>Letter spacing (px)</span><input type="number" id="prop-ls" value="${c.letterSpacing}" min="-5" max="20" /></label>
    ${colorField('Color','prop-color','prop-color-hex',c.color)}
  </div>
  ${paddingFields('title', c.padding)}`;
}

function bindTitleProps(blk) {
  const body = document.getElementById('propsBody');
  bindAlign(body, v => { blk.content.align = v; quickUpdate(blk); });
  bindColor(body,'prop-color','prop-color-hex', v => { blk.content.color = v; quickUpdate(blk); });
  body.querySelector('#prop-level')?.addEventListener('change', e => { blk.content.level = e.target.value; quickUpdate(blk); });
  body.querySelector('#prop-font-size')?.addEventListener('input', e => { blk.content.fontSize = +e.target.value; quickUpdate(blk); });
  body.querySelector('#prop-font-weight')?.addEventListener('change', e => { blk.content.fontWeight = +e.target.value; quickUpdate(blk); });
  body.querySelector('#prop-lh')?.addEventListener('input', e => { blk.content.lineHeight = +e.target.value; quickUpdate(blk); });
  body.querySelector('#prop-ls')?.addEventListener('input', e => { blk.content.letterSpacing = +e.target.value; quickUpdate(blk); });
  body.querySelector('#prop-font-family')?.addEventListener('change', e => { blk.content.fontFamily = e.target.value; quickUpdate(blk); });
  bindPadding(body, blk.content.padding, () => quickUpdate(blk));
}

/* ── Paragraph ─────────────────────────────────────────── */
function propsParagraphBlock(blk) {
  const c = blk.content;
  return `<div class="group">
    <p style="font-size:12px;color:#6b7280;margin:0 0 8px;">Double-click text on canvas to edit. Use these controls for style.</p>
    <div class="field"><span>Formatting</span>
      <div style="display:flex;gap:6px;flex-wrap:wrap;">
        <button onclick="document.execCommand('bold')" class="btn" style="font-weight:700;">B</button>
        <button onclick="document.execCommand('italic')" class="btn" style="font-style:italic;">I</button>
        <button onclick="document.execCommand('underline')" class="btn" style="text-decoration:underline;">U</button>
        <button onclick="promptLink()" class="btn">Link</button>
      </div>
    </div>
    ${alignField(c.align)}
    ${fontSizeField(c.fontSize)}
    ${fontFamilyField(c.fontFamily)}
    <label class="field"><span>Line height</span><input type="number" id="prop-lh" value="${c.lineHeight}" min="1" max="3" step="0.1" /></label>
    ${colorField('Color','prop-color','prop-color-hex',c.color)}
  </div>
  ${paddingFields('para', c.padding)}`;
}

function bindParaProps(blk) {
  const body = document.getElementById('propsBody');
  bindAlign(body, v => { blk.content.align = v; quickUpdate(blk); });
  bindColor(body,'prop-color','prop-color-hex', v => { blk.content.color = v; quickUpdate(blk); });
  body.querySelector('#prop-font-size')?.addEventListener('input', e => { blk.content.fontSize = +e.target.value; quickUpdate(blk); });
  body.querySelector('#prop-lh')?.addEventListener('input', e => { blk.content.lineHeight = +e.target.value; quickUpdate(blk); });
  body.querySelector('#prop-font-family')?.addEventListener('change', e => { blk.content.fontFamily = e.target.value; quickUpdate(blk); });
  bindPadding(body, blk.content.padding, () => quickUpdate(blk));
}

/* ── Image ─────────────────────────────────────────────── */
function propsImageBlock(blk) {
  const c = blk.content;
  return `<div class="group">
    <label class="field"><span>Image</span>
      <div style="display:flex;gap:6px;">
        <input type="text" id="prop-img-src" value="${c.src}" placeholder="https://…" style="flex:1" />
        <button id="prop-img-browse" class="btn">Browse</button>
      </div>
    </label>
    <label class="field"><span>Alt text</span><input type="text" id="prop-img-alt" value="${c.alt}" /></label>
    <label class="field"><span>Link URL</span><input type="url" id="prop-img-link" value="${c.link}" placeholder="https://…" /></label>
    ${alignField(c.align)}
    <div class="field-row">
      <label class="field"><span>Width</span><input type="number" id="prop-img-w" value="${c.width}" min="1" max="1200" /></label>
      <label class="field"><span>Unit</span><select id="prop-img-wu"><option value="%" ${c.widthUnit==='%'?'selected':''}>%</option><option value="px" ${c.widthUnit==='px'?'selected':''}>px</option></select></label>
    </div>
    <label class="field"><span>Border radius (px)</span><input type="number" id="prop-img-br" value="${c.borderRadius||0}" min="0" max="999" /></label>
  </div>
  ${paddingFields('img', c.padding)}`;
}

function bindImageProps(blk) {
  const body = document.getElementById('propsBody');
  bindAlign(body, v => { blk.content.align = v; quickUpdate(blk); });
  body.querySelector('#prop-img-src')?.addEventListener('change', e => { blk.content.src = e.target.value; quickUpdate(blk); });
  body.querySelector('#prop-img-alt')?.addEventListener('change', e => { blk.content.alt = e.target.value; quickUpdate(blk); });
  body.querySelector('#prop-img-link')?.addEventListener('change', e => { blk.content.link = e.target.value; quickUpdate(blk); });
  body.querySelector('#prop-img-w')?.addEventListener('input', e => { blk.content.width = +e.target.value; quickUpdate(blk); });
  body.querySelector('#prop-img-wu')?.addEventListener('change', e => { blk.content.widthUnit = e.target.value; quickUpdate(blk); });
  body.querySelector('#prop-img-br')?.addEventListener('input', e => { blk.content.borderRadius = +e.target.value; quickUpdate(blk); });
  body.querySelector('#prop-img-browse')?.addEventListener('click', () => {
    openImagePicker(url => { blk.content.src = url; body.querySelector('#prop-img-src').value = url; quickUpdate(blk); saveUndo(); });
  });
  bindPadding(body, blk.content.padding, () => quickUpdate(blk));
}

/* ── Button ─────────────────────────────────────────────── */
function propsButtonBlock(blk) {
  const c = blk.content;
  return `<div class="group">
    <label class="field"><span>Button text</span><input type="text" id="prop-btn-text" value="${c.text}" /></label>
    <label class="field"><span>Link URL</span><input type="url" id="prop-btn-link" value="${c.link}" placeholder="https://…" /></label>
    ${alignField(c.align)}
    <div class="field-row">
      <label class="field"><span>Pad X (px)</span><input type="number" id="prop-btn-px" value="${c.paddingX}" min="0" max="100" /></label>
      <label class="field"><span>Pad Y (px)</span><input type="number" id="prop-btn-py" value="${c.paddingY}" min="0" max="100" /></label>
    </div>
    <label class="field"><span>Border radius (px)</span><input type="number" id="prop-btn-br" value="${c.borderRadius}" min="0" max="999" /></label>
    ${fontSizeField(c.fontSize)}
    <label class="field"><span>Font weight</span><select id="prop-btn-fw"><option value="400" ${c.fontWeight==400?'selected':''}>Normal</option><option value="700" ${c.fontWeight==700?'selected':''}>Bold</option><option value="800" ${c.fontWeight==800?'selected':''}>Extra bold</option></select></label>
    ${colorField('Background','prop-btn-bg','prop-btn-bg-hex',c.backgroundColor)}
    ${colorField('Text color','prop-btn-fg','prop-btn-fg-hex',c.color)}
  </div>
  ${paddingFields('btn', c.padding)}`;
}

function bindButtonProps(blk) {
  const body = document.getElementById('propsBody');
  bindAlign(body, v => { blk.content.align = v; quickUpdate(blk); });
  bindColor(body,'prop-btn-bg','prop-btn-bg-hex', v => { blk.content.backgroundColor = v; quickUpdate(blk); });
  bindColor(body,'prop-btn-fg','prop-btn-fg-hex', v => { blk.content.color = v; quickUpdate(blk); });
  ['btn-text','btn-link','btn-px','btn-py','btn-br','font-size','btn-fw'].forEach(id => {
    body.querySelector(`#prop-${id}`)?.addEventListener('input', e => {
      const map = {'btn-text':'text','btn-link':'link','btn-px':'paddingX','btn-py':'paddingY','btn-br':'borderRadius','font-size':'fontSize','btn-fw':'fontWeight'};
      const key = map[id];
      blk.content[key] = ['text','link'].includes(key) ? e.target.value : +e.target.value;
      quickUpdate(blk);
    });
  });
  bindPadding(body, blk.content.padding, () => quickUpdate(blk));
}

/* ── Divider ─────────────────────────────────────────────── */
function propsDividerBlock(blk) {
  const c = blk.content;
  return `<div class="group">
    ${colorField('Color','prop-div-color','prop-div-color-hex',c.color)}
    <label class="field"><span>Thickness (px)</span><input type="number" id="prop-div-h" value="${c.height}" min="1" max="20" /></label>
    <div class="field-row">
      <label class="field"><span>Width (%)</span><input type="number" id="prop-div-w" value="${c.width}" min="10" max="100" /></label>
      <label class="field"><span>Align</span><select id="prop-div-align"><option value="left" ${c.align==='left'?'selected':''}>Left</option><option value="center" ${c.align==='center'?'selected':''}>Center</option><option value="right" ${c.align==='right'?'selected':''}>Right</option></select></label>
    </div>
  </div>
  ${paddingFields('div', c.padding)}`;
}

function bindDividerProps(blk) {
  const body = document.getElementById('propsBody');
  bindColor(body,'prop-div-color','prop-div-color-hex', v => { blk.content.color = v; quickUpdate(blk); });
  body.querySelector('#prop-div-h')?.addEventListener('input', e => { blk.content.height = +e.target.value; quickUpdate(blk); });
  body.querySelector('#prop-div-w')?.addEventListener('input', e => { blk.content.width = +e.target.value; quickUpdate(blk); });
  body.querySelector('#prop-div-align')?.addEventListener('change', e => { blk.content.align = e.target.value; quickUpdate(blk); });
  bindPadding(body, blk.content.padding, () => quickUpdate(blk));
}

/* ── Spacer ─────────────────────────────────────────────── */
function propsSpacerBlock(blk) {
  return `<div class="group"><label class="field"><span>Height (px)</span><input type="number" id="prop-spacer-h" value="${blk.content.height}" min="4" max="400" /></label></div>`;
}
function bindSpacerProps(blk) {
  document.getElementById('propsBody').querySelector('#prop-spacer-h')?.addEventListener('input', e => { blk.content.height = +e.target.value; quickUpdate(blk); });
}

/* ── HTML ─────────────────────────────────────────────────── */
function propsHtmlBlock(blk) {
  return `<div class="group"><label class="field"><span>Custom HTML</span><textarea id="prop-html-code">${escHtml(blk.content.code)}</textarea></label><button id="prop-html-apply" class="btn" style="margin-top:4px;">Apply</button></div>`;
}
function bindHtmlProps(blk) {
  document.getElementById('propsBody').querySelector('#prop-html-apply')?.addEventListener('click', () => {
    blk.content.code = document.getElementById('prop-html-code').value;
    quickUpdate(blk); saveUndo();
  });
}

/* ── Social ─────────────────────────────────────────────── */
function propsSocialBlock(blk) {
  const c = blk.content;
  const nets = ['facebook','twitter','instagram','linkedin','youtube','pinterest','tiktok','whatsapp'];
  const netRows = c.networks.map((n, i) => `
    <div class="field-row" style="margin-bottom:6px;">
      <select data-net-type="${i}">${nets.map(s => `<option value="${s}" ${n.type===s?'selected':''}>${s}</option>`).join('')}</select>
      <input type="url" data-net-url="${i}" value="${n.url}" placeholder="https://…" />
      <button data-net-del="${i}" class="btn" title="Remove">✕</button>
    </div>`).join('');
  return `<div class="group">
    ${alignField(c.align)}
    <label class="field"><span>Icon size (px)</span><input type="number" id="prop-social-size" value="${c.iconSize}" min="16" max="96" /></label>
    <label class="field"><span>Icon style</span><select id="prop-social-style"><option value="circle" ${c.iconStyle==='circle'?'selected':''}>Circle</option><option value="rounded" ${c.iconStyle==='rounded'?'selected':''}>Rounded</option><option value="square" ${c.iconStyle==='square'?'selected':''}>Square</option></select></label>
    <h5 style="margin-top:12px;font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:#6b7280;">Networks</h5>
    <div id="prop-social-nets">${netRows}</div>
    <button id="prop-social-add" class="btn" style="width:100%;margin-top:6px;">+ Add network</button>
  </div>
  ${paddingFields('social', c.padding)}`;
}
function bindSocialProps(blk) {
  const body = document.getElementById('propsBody');
  bindAlign(body, v => { blk.content.align = v; quickUpdate(blk); });
  body.querySelector('#prop-social-size')?.addEventListener('input', e => { blk.content.iconSize = +e.target.value; quickUpdate(blk); });
  body.querySelector('#prop-social-style')?.addEventListener('change', e => { blk.content.iconStyle = e.target.value; quickUpdate(blk); });
  function bindNets() {
    body.querySelectorAll('[data-net-type]').forEach(el => {
      el.addEventListener('change', e => { blk.content.networks[+el.dataset.netType].type = e.target.value; quickUpdate(blk); });
    });
    body.querySelectorAll('[data-net-url]').forEach(el => {
      el.addEventListener('change', e => { blk.content.networks[+el.dataset.netUrl].url = e.target.value; quickUpdate(blk); });
    });
    body.querySelectorAll('[data-net-del]').forEach(el => {
      el.addEventListener('click', () => { blk.content.networks.splice(+el.dataset.netDel, 1); saveUndo(); renderProps(); quickUpdate(blk); });
    });
  }
  bindNets();
  body.querySelector('#prop-social-add')?.addEventListener('click', () => {
    blk.content.networks.push({ type:'facebook', url:'' });
    saveUndo(); renderProps(); quickUpdate(blk);
  });
  bindPadding(body, blk.content.padding, () => quickUpdate(blk));
}

/* ── Menu ─────────────────────────────────────────────── */
function propsMenuBlock(blk) {
  const c = blk.content;
  const itemRows = c.items.map((it, i) => `
    <div class="field-row" style="margin-bottom:6px;">
      <input type="text" data-menu-label="${i}" value="${it.label}" placeholder="Label" />
      <input type="url" data-menu-link="${i}" value="${it.link}" placeholder="https://…" />
      <button data-menu-del="${i}" class="btn" title="Remove">✕</button>
    </div>`).join('');
  return `<div class="group">
    ${alignField(c.align)}
    ${fontSizeField(c.fontSize)}
    ${colorField('Color','prop-menu-color','prop-menu-color-hex',c.color)}
    <label class="field"><span>Separator</span><input type="text" id="prop-menu-sep" value="${c.separator}" style="width:60px;" /></label>
    <h5 style="margin-top:12px;font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:#6b7280;">Items</h5>
    <div id="prop-menu-items">${itemRows}</div>
    <button id="prop-menu-add" class="btn" style="width:100%;margin-top:6px;">+ Add item</button>
  </div>
  ${paddingFields('menu', c.padding)}`;
}
function bindMenuProps(blk) {
  const body = document.getElementById('propsBody');
  bindAlign(body, v => { blk.content.align = v; quickUpdate(blk); });
  bindColor(body,'prop-menu-color','prop-menu-color-hex', v => { blk.content.color = v; quickUpdate(blk); });
  body.querySelector('#prop-font-size')?.addEventListener('input', e => { blk.content.fontSize = +e.target.value; quickUpdate(blk); });
  body.querySelector('#prop-menu-sep')?.addEventListener('input', e => { blk.content.separator = e.target.value; quickUpdate(blk); });
  function bindItems() {
    body.querySelectorAll('[data-menu-label]').forEach(el => el.addEventListener('input', e => { blk.content.items[+el.dataset.menuLabel].label = e.target.value; quickUpdate(blk); }));
    body.querySelectorAll('[data-menu-link]').forEach(el => el.addEventListener('change', e => { blk.content.items[+el.dataset.menuLink].link = e.target.value; quickUpdate(blk); }));
    body.querySelectorAll('[data-menu-del]').forEach(el => el.addEventListener('click', () => { blk.content.items.splice(+el.dataset.menuDel, 1); saveUndo(); renderProps(); quickUpdate(blk); }));
  }
  bindItems();
  body.querySelector('#prop-menu-add')?.addEventListener('click', () => { blk.content.items.push({ label:'New item', link:'#' }); saveUndo(); renderProps(); quickUpdate(blk); });
  bindPadding(body, blk.content.padding, () => quickUpdate(blk));
}

/* ── Video ─────────────────────────────────────────────── */
function propsVideoBlock(blk) {
  const c = blk.content;
  return `<div class="group">
    <label class="field"><span>Video link URL</span><input type="url" id="prop-vid-link" value="${c.link}" placeholder="https://youtube.com/…" /></label>
    <label class="field"><span>Thumbnail image</span>
      <div style="display:flex;gap:6px;">
        <input type="text" id="prop-vid-thumb" value="${c.thumbnail}" placeholder="https://… or browse" style="flex:1" />
        <button id="prop-vid-browse" class="btn">Browse</button>
      </div>
    </label>
    <label class="field"><span>Alt text</span><input type="text" id="prop-vid-title" value="${c.title||''}" /></label>
  </div>
  ${paddingFields('vid', c.padding)}`;
}
function bindVideoProps(blk) {
  const body = document.getElementById('propsBody');
  body.querySelector('#prop-vid-link')?.addEventListener('change', e => { blk.content.link = e.target.value; quickUpdate(blk); });
  body.querySelector('#prop-vid-thumb')?.addEventListener('change', e => { blk.content.thumbnail = e.target.value; quickUpdate(blk); });
  body.querySelector('#prop-vid-title')?.addEventListener('input', e => { blk.content.title = e.target.value; quickUpdate(blk); });
  body.querySelector('#prop-vid-browse')?.addEventListener('click', () => {
    openImagePicker(url => { blk.content.thumbnail = url; body.querySelector('#prop-vid-thumb').value = url; quickUpdate(blk); saveUndo(); });
  });
  bindPadding(body, blk.content.padding, () => quickUpdate(blk));
}

/* ── Row props ─────────────────────────────────────────── */
function propsRow(row) {
  const numCols = row.columns.length;
  return `<div class="group">
    ${colorField('Row background','prop-row-bg','prop-row-bg-hex', row.backgroundColor === 'transparent' ? '#ffffff' : row.backgroundColor)}
    ${colorField('Content background','prop-row-cbg','prop-row-cbg-hex', row.contentBackgroundColor === 'transparent' ? '#ffffff' : row.contentBackgroundColor)}
    <label class="field"><span>Columns</span><select id="prop-row-cols">
      ${[1,2,3,4].map(n => `<option value="${n}" ${numCols===n?'selected':''}>${n}</option>`).join('')}
    </select></label>
  </div>
  <div class="group"><h5>Row padding (px)</h5>
    <div class="field-row four">
      <label class="field"><span>Top</span><input type="number" class="p-top" value="${row.padding.top}" min="0" max="200" /></label>
      <label class="field"><span>Right</span><input type="number" class="p-right" value="${row.padding.right}" min="0" max="200" /></label>
      <label class="field"><span>Bottom</span><input type="number" class="p-bottom" value="${row.padding.bottom}" min="0" max="200" /></label>
      <label class="field"><span>Left</span><input type="number" class="p-left" value="${row.padding.left}" min="0" max="200" /></label>
    </div>
  </div>`;
}
function bindRowProps(row) {
  const body = document.getElementById('propsBody');
  bindColor(body,'prop-row-bg','prop-row-bg-hex', v => { row.backgroundColor = v; renderDoc(); });
  bindColor(body,'prop-row-cbg','prop-row-cbg-hex', v => { row.contentBackgroundColor = v; renderDoc(); });
  body.querySelector('#prop-row-cols')?.addEventListener('change', e => {
    const n = +e.target.value;
    const cur = row.columns.length;
    if (n > cur) for (let i = cur; i < n; i++) row.columns.push(makeCol(12/n));
    else if (n < cur) row.columns.splice(n);
    row.columns.forEach(c => c.weight = 12/n);
    saveUndo(); renderDoc();
  });
  bindPadding(body, row.padding, () => { saveUndo(); renderDoc(); });
}

function escHtml(s) {
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

/* ── HTML Export ───────────────────────────────────────── */
function exportHtml() {
  const s = doc.settings;
  const bodyRows = doc.rows.map(exportRow).join('\n');
  const preheader = s.preheader ? `<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${escHtml(s.preheader)}</div>` : '';
  return `<!doctype html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta http-equiv="X-UA-Compatible" content="IE=edge" />
<meta name="x-apple-disable-message-reformatting" />
<title>${escHtml(doc.name)}</title>
<!--[if mso]>
<noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript>
<![endif]-->
<style>
  * { box-sizing: border-box; }
  body, html { margin: 0; padding: 0; width: 100% !important; -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
  table { border-collapse: collapse; mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
  img { border: 0; outline: none; text-decoration: none; display: block; }
  a { text-decoration: none; }
  .email-preheader { display: none; max-height: 0; overflow: hidden; }
  @media (max-width: 600px) {
    .email-wrapper { width: 100% !important; }
    .email-col { display: block !important; width: 100% !important; }
    .mobile-center { text-align: center !important; }
    img { width: 100% !important; height: auto !important; }
  }
</style>
</head>
<body style="margin:0;padding:0;background:${s.backgroundColor};font-family:${s.fontFamily};">
${preheader}
<center>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${s.backgroundColor};">
  <tr><td align="center" style="padding:0;">
    <!--[if mso]>
    <table role="presentation" width="${s.width}" cellpadding="0" cellspacing="0"><tr><td>
    <![endif]-->
    <table role="presentation" class="email-wrapper" width="${s.width}" cellpadding="0" cellspacing="0" style="width:${s.width}px;max-width:${s.width}px;margin:0 auto;background:${s.contentBackgroundColor};">
${bodyRows}
    </table>
    <!--[if mso]></td></tr></table><![endif]-->
  </td></tr>
</table>
</center>
</body>
</html>`;
}

function exportRow(row) {
  const rowBg = row.backgroundColor !== 'transparent' ? row.backgroundColor : 'transparent';
  const contentBg = row.contentBackgroundColor !== 'transparent' ? row.contentBackgroundColor : 'transparent';
  const p = row.padding;
  const totalCols = row.columns.reduce((s, c) => s + c.weight, 0) || 12;
  const colsHtml = row.columns.map(col => exportCol(col, totalCols)).join('\n');

  return `      <tr>
        <td align="center" bgcolor="${rowBg === 'transparent' ? '' : rowBg}" style="background:${rowBg === 'transparent' ? 'transparent' : rowBg};padding:${padCss(p)};">
          <!--[if mso]><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><![endif]-->
          ${colsHtml}
          <!--[if mso]></tr></table><![endif]-->
        </td>
      </tr>`;
}

function exportCol(col, totalWeight) {
  const pct = Math.round((col.weight / totalWeight) * 100);
  const contentBg = col.backgroundColor !== 'transparent' ? col.backgroundColor : '';
  const p = col.padding;
  const blocksHtml = col.blocks.map(exportBlock).join('\n');
  const bgStyle = contentBg ? `background:${contentBg};` : '';

  return `<!--[if mso]><td width="${pct}%" valign="${col.verticalAlign||'top'}" style="padding:${padCss(p)};${bgStyle}"><![endif]-->
            <div class="email-col" style="display:inline-block;width:100%;max-width:${pct}%;vertical-align:${col.verticalAlign||'top'};padding:${padCss(p)};${bgStyle}">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                ${blocksHtml}
              </table>
            </div>
            <!--[if mso]></td><![endif]-->`;
}

function exportBlock(blk) {
  const c = blk.content;
  const p = c.padding || { top:0, right:0, bottom:0, left:0 };

  switch (blk.type) {
    case 'title': {
      const ff = c.fontFamily || 'inherit';
      return `<tr><td style="padding:${padCss(p)};">
        <${c.level} style="margin:0;font-family:${ff};font-size:${c.fontSize}px;font-weight:${c.fontWeight};color:${c.color};text-align:${c.align};line-height:${c.lineHeight};letter-spacing:${c.letterSpacing}px;">${c.text}</${c.level}>
      </td></tr>`;
    }
    case 'paragraph': {
      const ff = c.fontFamily || 'inherit';
      return `<tr><td style="padding:${padCss(p)};">
        <div style="font-family:${ff};font-size:${c.fontSize}px;color:${c.color};text-align:${c.align};line-height:${c.lineHeight};">${c.html}</div>
      </td></tr>`;
    }
    case 'image': {
      const wStyle = c.widthUnit === '%' ? `width:${c.width}%` : `width:${c.width}px`;
      const img = `<img src="${c.src}" alt="${escHtml(c.alt)}" width="${c.width}${c.widthUnit}" style="${wStyle};max-width:100%;height:auto;border-radius:${c.borderRadius||0}px;display:block;" />`;
      const aligned = c.align === 'center' ? 'margin:0 auto;' : c.align === 'right' ? 'margin-left:auto;' : '';
      const inner = c.link ? `<a href="${c.link}" style="display:block;${aligned}">${img}</a>` : `<div style="${aligned}">${img}</div>`;
      return `<tr><td align="${c.align}" style="padding:${padCss(p)};">${inner}</td></tr>`;
    }
    case 'button': {
      const ff = c.fontFamily || 'inherit';
      const w = c.fullWidth ? 'width:100%;' : '';
      return `<tr><td align="${c.align}" style="padding:${padCss(p)};">
        <!--[if mso]><v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${c.link}" style="height:auto;v-text-anchor:middle;width:auto;" arcsize="${Math.round(c.borderRadius/2)}%" stroke="f" fillcolor="${c.backgroundColor}"><w:anchorlock/><center style="color:${c.color};font-family:${ff};font-size:${c.fontSize}px;font-weight:${c.fontWeight};">${c.text}</center></v:roundrect><![endif]-->
        <!--[if !mso]><!--><a href="${c.link}" style="${w}display:inline-block;background:${c.backgroundColor};color:${c.color};font-family:${ff};font-size:${c.fontSize}px;font-weight:${c.fontWeight};text-decoration:none;padding:${c.paddingY}px ${c.paddingX}px;border-radius:${c.borderRadius}px;mso-hide:all;">${c.text}</a><!--<![endif]-->
      </td></tr>`;
    }
    case 'divider': {
      const ml = c.align === 'center' || c.align === 'right' ? 'auto' : '0';
      const mr = c.align === 'center' || c.align === 'left' ? 'auto' : '0';
      return `<tr><td style="padding:${padCss(p)};"><table role="presentation" cellpadding="0" cellspacing="0" style="width:${c.width}%;margin:0 ${mr} 0 ${ml};"><tr><td style="border-top:${c.height}px solid ${c.color};font-size:0;line-height:0;">&nbsp;</td></tr></table></td></tr>`;
    }
    case 'spacer':
      return `<tr><td style="font-size:1px;line-height:1px;height:${c.height}px;"> </td></tr>`;
    case 'html':
      return `<tr><td>${c.code}</td></tr>`;
    case 'social': {
      const icons = c.networks.map(n => {
        const colors = { facebook:'#1877f2',twitter:'#1da1f2',instagram:'#e1306c',linkedin:'#0a66c2',youtube:'#ff0000',pinterest:'#e60023',tiktok:'#000000',whatsapp:'#25d366' };
        const bg = colors[n.type] || '#374151';
        const radius = c.iconStyle === 'circle' ? '50%' : c.iconStyle === 'rounded' ? '6px' : '0';
        const letter = n.type[0].toUpperCase();
        const sz = c.iconSize;
        return `<a href="${n.url||'#'}" style="display:inline-block;margin:0 4px;"><span style="display:inline-flex;align-items:center;justify-content:center;width:${sz}px;height:${sz}px;border-radius:${radius};background:${bg};color:#fff;font-size:${Math.round(sz*0.44)}px;font-weight:700;font-family:Arial;text-decoration:none;">${letter}</span></a>`;
      }).join('');
      return `<tr><td align="${c.align}" style="padding:${padCss(p)};">${icons}</td></tr>`;
    }
    case 'menu': {
      const ff = c.fontFamily || 'inherit';
      const items = c.items.map((it, i) => {
        const sep = i < c.items.length - 1 ? `<span style="color:#9ca3af;margin:0 8px;">${c.separator}</span>` : '';
        return `<a href="${it.link}" style="color:${c.color};font-size:${c.fontSize}px;font-family:${ff};text-decoration:none;">${it.label}</a>${sep}`;
      }).join('');
      return `<tr><td align="${c.align}" style="padding:${padCss(p)};">${items}</td></tr>`;
    }
    case 'video': {
      const thumb = c.thumbnail || '';
      return `<tr><td align="center" style="padding:${padCss(p)};"><a href="${c.link||'#'}"><img src="${thumb}" alt="${escHtml(c.title||'Video')}" style="max-width:100%;height:auto;display:block;margin:0 auto;" /></a></td></tr>`;
    }
    default: return '';
  }
}

/* ── Save / Load ───────────────────────────────────────── */
const STORAGE_KEY = 'beefreer_emails';

function saveToStorage(name) {
  const n = name || doc.name || 'Untitled';
  const all = loadAllSaved();
  all[n] = { doc: clone(doc), savedAt: new Date().toISOString() };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
}

function loadAllSaved() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); } catch { return {}; }
}

function loadDoc(saved) {
  doc = clone(saved);
  selectedId = null; selectedType = null;
  undoStack = []; redoStack = [];
  updateUndoButtons();
  document.getElementById('emailName').value = doc.name;
  applyCanvasBg();
  syncSettingsFields();
  renderDoc();
  toast('Loaded "' + doc.name + '"');
}

/* ── Image picker ──────────────────────────────────────── */
let _imgCallback = null;

function openImagePicker(cb) {
  _imgCallback = cb;
  document.getElementById('imgUrl').value = '';
  document.getElementById('imgFile').value = '';
  openModal('modalImage');
}

/* ── Toast ─────────────────────────────────────────────── */
let _toastTimer = null;
function toast(msg, duration = 2400) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(_toastTimer);
  _toastTimer = setTimeout(() => el.classList.add('hidden'), duration);
}

/* ── Modal helpers ─────────────────────────────────────── */
function openModal(id) { document.getElementById(id).classList.remove('hidden'); }
function closeModal(id) { document.getElementById(id).classList.add('hidden'); }

function promptLink() {
  const url = window.prompt('Enter link URL:', 'https://');
  if (url) document.execCommand('createLink', false, url);
}

/* ── Templates modal ───────────────────────────────────── */
function buildTemplatesGrid() {
  const grid = document.getElementById('templatesGrid');
  if (!window.BF_TEMPLATES) return;
  grid.innerHTML = window.BF_TEMPLATES.map(t => {
    const thumb = t.doc.rows.length ? `<iframe srcdoc="${escAttr(exportDocHtml(t.doc))}" title="${escHtml(t.name)}" scrolling="no"></iframe>` : `<div style="display:grid;place-items:center;height:100%;color:#9ca3af;font-size:13px;">Blank</div>`;
    return `<div class="tpl-card" data-tpl="${t.id}">
      <div class="tpl-thumb">${thumb}</div>
      <div class="tpl-meta"><h4>${escHtml(t.name)}</h4><p>${escHtml(t.description)}</p></div>
    </div>`;
  }).join('');
  grid.querySelectorAll('.tpl-card').forEach(card => {
    card.addEventListener('click', () => {
      const tpl = window.BF_TEMPLATES.find(t => t.id === card.dataset.tpl);
      if (!tpl) return;
      loadDoc(tpl.doc);
      closeModal('modalTemplates');
    });
  });
}

function exportDocHtml(d) {
  const orig = doc;
  doc = d;
  const html = exportHtml();
  doc = orig;
  return html;
}

function escAttr(s) {
  return String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;');
}

/* ── Load modal ─────────────────────────────────────────── */
function buildLoadModal() {
  const list = document.getElementById('savedList');
  const all = loadAllSaved();
  const keys = Object.keys(all);
  if (!keys.length) { list.innerHTML = '<li class="empty">No saved emails yet.</li>'; return; }
  list.innerHTML = keys.map(k => {
    const d = new Date(all[k].savedAt);
    const dt = d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'});
    return `<li><div class="meta"><b>${escHtml(k)}</b><span>${dt}</span></div>
      <div class="actions">
        <button class="btn" data-load="${k}">Open</button>
        <button class="btn" data-del="${k}" style="color:red;">Delete</button>
      </div></li>`;
  }).join('');
  list.querySelectorAll('[data-load]').forEach(btn => {
    btn.addEventListener('click', () => { loadDoc(all[btn.dataset.load].doc); closeModal('modalLoad'); });
  });
  list.querySelectorAll('[data-del]').forEach(btn => {
    btn.addEventListener('click', () => {
      const all2 = loadAllSaved();
      delete all2[btn.dataset.del];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(all2));
      buildLoadModal();
    });
  });
}

/* ── Keyboard shortcuts ─────────────────────────────────── */
document.addEventListener('keydown', e => {
  if (e.target.matches('input,select,textarea,[contenteditable]')) return;
  if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); undo(); }
  if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.shiftKey && e.key === 'z'))) { e.preventDefault(); redo(); }
  if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
    e.preventDefault();
    if (selectedType === 'block') {
      const f = findBlock(selectedId);
      if (f) { const ci = f.row.columns.indexOf(f.col); handleBlockAction('blk-del', selectedId, f.row.id, ci); }
    } else if (selectedType === 'row') {
      const ri = doc.rows.findIndex(r => r.id === selectedId);
      if (ri !== -1) handleRowAction('row-del', selectedId, ri);
    }
  }
  if (e.key === 'Escape') deselect();
});

/* ── Boot ───────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  buildPalette();
  buildSettingsPanel();
  applyCanvasBg();
  renderDoc();
  updateUndoButtons();

  // Tabs
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.tabpanel').forEach(p => p.classList.add('hidden'));
      tab.classList.add('active');
      document.querySelector(`[data-panel="${tab.dataset.tab}"]`).classList.remove('hidden');
    });
  });

  // Topbar
  document.getElementById('btnUndo').addEventListener('click', undo);
  document.getElementById('btnRedo').addEventListener('click', redo);

  const btnDesktop = document.getElementById('btnDesktop');
  const btnMobile  = document.getElementById('btnMobile');
  const wrap = document.getElementById('canvasWrap');
  btnDesktop.addEventListener('click', () => { btnDesktop.classList.add('active'); btnMobile.classList.remove('active'); wrap.classList.remove('mobile'); });
  btnMobile.addEventListener('click', ()  => { btnMobile.classList.add('active'); btnDesktop.classList.remove('active'); wrap.classList.add('mobile'); });

  document.getElementById('btnNew').addEventListener('click', () => {
    if (doc.rows.length && !confirm('Start a new email? Unsaved changes will be lost.')) return;
    doc = newDoc();
    selectedId = null; selectedType = null;
    undoStack = []; redoStack = [];
    updateUndoButtons();
    document.getElementById('emailName').value = doc.name;
    applyCanvasBg();
    syncSettingsFields();
    renderDoc();
    document.getElementById('propsBody').innerHTML = '<p class="muted">Select a block to edit its properties.</p>';
  });

  document.getElementById('btnSave').addEventListener('click', () => {
    const name = document.getElementById('emailName').value.trim() || 'Untitled';
    doc.name = name;
    saveToStorage(name);
    toast('Saved "' + name + '"');
  });

  document.getElementById('btnLoad').addEventListener('click', () => { buildLoadModal(); openModal('modalLoad'); });

  document.getElementById('btnTemplates').addEventListener('click', () => { buildTemplatesGrid(); openModal('modalTemplates'); });

  document.getElementById('btnExport').addEventListener('click', () => {
    const html = exportHtml();
    document.getElementById('exportArea').value = html;
    openModal('modalExport');
  });

  document.getElementById('copyHtml').addEventListener('click', () => {
    navigator.clipboard.writeText(document.getElementById('exportArea').value)
      .then(() => toast('Copied to clipboard'))
      .catch(() => { document.getElementById('exportArea').select(); document.execCommand('copy'); toast('Copied to clipboard'); });
  });

  document.getElementById('downloadHtml').addEventListener('click', () => {
    const blob = new Blob([document.getElementById('exportArea').value], { type: 'text/html' });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: (doc.name || 'email') + '.html' });
    a.click();
    URL.revokeObjectURL(a.href);
  });

  document.getElementById('btnPreview').addEventListener('click', () => {
    const html = exportHtml();
    const frame = document.getElementById('previewFrame');
    frame.srcdoc = html;
    openModal('modalPreview');
  });

  document.getElementById('previewDesktop').addEventListener('click', () => {
    document.getElementById('previewDesktop').classList.add('active');
    document.getElementById('previewMobile').classList.remove('active');
    document.querySelector('.preview-body').classList.remove('mobile');
  });
  document.getElementById('previewMobile').addEventListener('click', () => {
    document.getElementById('previewMobile').classList.add('active');
    document.getElementById('previewDesktop').classList.remove('active');
    document.querySelector('.preview-body').classList.add('mobile');
  });

  // Email name
  document.getElementById('emailName').addEventListener('change', e => { doc.name = e.target.value; });

  // Close modals
  document.querySelectorAll('[data-close-modal]').forEach(btn => {
    btn.addEventListener('click', () => btn.closest('.modal').classList.add('hidden'));
  });
  document.querySelectorAll('.modal').forEach(m => {
    m.addEventListener('click', e => { if (e.target === m) m.classList.add('hidden'); });
  });

  // Image picker
  document.getElementById('imgConfirm').addEventListener('click', () => {
    const url = document.getElementById('imgUrl').value.trim();
    const file = document.getElementById('imgFile').files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = e => { if (_imgCallback) _imgCallback(e.target.result); closeModal('modalImage'); };
      reader.readAsDataURL(file);
    } else if (url) {
      if (_imgCallback) _imgCallback(url);
      closeModal('modalImage');
    } else {
      toast('Please enter a URL or choose a file.');
    }
  });

  // Props close
  document.getElementById('propsClose').addEventListener('click', deselect);

  // Canvas click to deselect
  document.getElementById('canvas').addEventListener('click', e => {
    if (e.target === document.getElementById('canvas')) deselect();
  });

  // Try auto-load last session
  const all = loadAllSaved();
  const keys = Object.keys(all);
  if (keys.length) {
    const last = all[keys[keys.length - 1]];
    if (last && last.doc && last.doc.rows) {
      loadDoc(last.doc);
      return;
    }
  }

  // First-time: load newsletter template
  if (window.BF_TEMPLATES && window.BF_TEMPLATES.length > 1) {
    loadDoc(window.BF_TEMPLATES[1].doc);
  }
});
