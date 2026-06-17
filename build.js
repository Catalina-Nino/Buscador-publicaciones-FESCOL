#!/usr/bin/env node
// Generates self-contained index.html with publication data embedded

const fs = require('fs');

const data = JSON.parse(fs.readFileSync('./data.json', 'utf8'));

const CATEGORY_LABELS = {
  paz: 'Paz',
  seguridad: 'Seguridad',
  drogas: 'Drogas',
  sindicatos: 'Sindicatos',
  'derechos laborales': 'Derechos Laborales',
  'medio ambiente': 'Medio Ambiente',
  'transición energética': 'Transición Energética',
  participación: 'Participación',
  'derechos humanos': 'Derechos Humanos',
  'justicia social': 'Justicia Social',
  género: 'Género',
  paridad: 'Paridad',
  juventud: 'Juventud',
  cuidado: 'Cuidado',
  cooperación: 'Cooperación',
  internacional: 'Internacional',
};

const CATEGORY_COLORS = {
  paz: '#2e7d32',
  seguridad: '#1565c0',
  drogas: '#e65100',
  sindicatos: '#6a1b9a',
  'derechos laborales': '#ad1457',
  'medio ambiente': '#00695c',
  'transición energética': '#f57f17',
  participación: '#283593',
  'derechos humanos': '#c62828',
  'justicia social': '#4527a0',
  género: '#d81b60',
  paridad: '#7b1fa2',
  juventud: '#0277bd',
  cuidado: '#bf360c',
  cooperación: '#33691e',
  internacional: '#006064',
};

const catCounts = {};
for (const pub of data.publications) {
  for (const cat of pub.categories) {
    catCounts[cat] = (catCounts[cat] || 0) + 1;
  }
}

// Build sorted unique authors list (by frequency desc)
const authorFreq = {};
for (const pub of data.publications) {
  if (pub.author && pub.author.trim()) {
    authorFreq[pub.author.trim()] = (authorFreq[pub.author.trim()] || 0) + 1;
  }
}
const authorList = Object.entries(authorFreq)
  .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  .map(([name]) => name);

const categories = data.categories;
const dataJson = JSON.stringify(data.publications);
const authorsJson = JSON.stringify(authorList);
const scrapedAt = new Date(data.scraped_at).toLocaleDateString('es-CO', {
  year: 'numeric', month: 'long', day: 'numeric'
});

const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Publicaciones FES Colombia — Buscador por Categorías</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

    :root {
      --fes-red: #c0392b;
      --fes-dark: #1a1a2e;
      --fes-navy: #16213e;
      --fes-mid: #0f3460;
      --bg: #f4f6f9;
      --card-bg: #ffffff;
      --text: #212121;
      --text-muted: #666;
      --border: #e0e0e0;
      --shadow: 0 2px 8px rgba(0,0,0,0.08);
      --radius: 10px;
    }

    body {
      font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
      background: var(--bg);
      color: var(--text);
      min-height: 100vh;
    }

    /* ── Header ── */
    header {
      background: linear-gradient(135deg, var(--fes-dark) 0%, var(--fes-mid) 100%);
      color: white;
      padding: 32px 24px 28px;
      text-align: center;
    }
    .header-logo {
      font-size: 13px;
      font-weight: 600;
      letter-spacing: 3px;
      text-transform: uppercase;
      opacity: 0.7;
      margin-bottom: 10px;
    }
    header h1 {
      font-size: clamp(22px, 4vw, 34px);
      font-weight: 700;
      line-height: 1.2;
      margin-bottom: 8px;
    }
    header p {
      font-size: 15px;
      opacity: 0.75;
    }
    .red-line {
      width: 60px; height: 4px;
      background: var(--fes-red);
      border-radius: 2px;
      margin: 14px auto 0;
    }

    /* ── Controls ── */
    .controls {
      background: white;
      border-bottom: 1px solid var(--border);
      padding: 20px 24px;
      position: sticky;
      top: 0;
      z-index: 100;
      box-shadow: 0 2px 12px rgba(0,0,0,0.06);
    }
    .search-row {
      max-width: 960px;
      margin: 0 auto 16px;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }
    .search-field {
      position: relative;
    }
    .search-icon {
      position: absolute;
      left: 14px;
      top: 50%;
      transform: translateY(-50%);
      color: #999;
      font-size: 17px;
      pointer-events: none;
    }
    .search-field input {
      width: 100%;
      padding: 12px 14px 12px 42px;
      border: 2px solid var(--border);
      border-radius: var(--radius);
      font-size: 15px;
      outline: none;
      transition: border-color 0.2s;
      color: var(--text);
      background: white;
    }
    .search-field input:focus { border-color: var(--fes-mid); }
    .author-active input { border-color: #6a1b9a !important; background: #fdf6ff !important; }
    @media (max-width: 600px) {
      .search-row { grid-template-columns: 1fr; }
    }

    .filters {
      max-width: 960px;
      margin: 0 auto;
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      align-items: center;
    }
    .filter-btn {
      padding: 7px 15px;
      border-radius: 999px;
      border: 2px solid var(--border);
      background: white;
      cursor: pointer;
      font-size: 13px;
      font-weight: 500;
      color: var(--text-muted);
      transition: all 0.18s;
      white-space: nowrap;
      line-height: 1.4;
    }
    .filter-btn:hover { border-color: #aaa; color: var(--text); }
    .filter-btn.active {
      color: white;
      border-color: transparent;
    }
    .filter-btn[data-cat=""] { }
    .filter-btn[data-cat=""].active { background: var(--fes-dark); }

    .filter-count {
      display: inline-block;
      background: rgba(255,255,255,0.25);
      border-radius: 999px;
      padding: 1px 7px;
      font-size: 11px;
      margin-left: 4px;
      font-weight: 600;
    }
    .filter-btn:not(.active) .filter-count {
      background: var(--bg);
      color: var(--text-muted);
    }

    /* ── Results bar ── */
    .results-bar {
      max-width: 960px;
      margin: 18px auto 0;
      padding: 0 24px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      color: var(--text-muted);
      font-size: 14px;
      flex-wrap: wrap;
      gap: 8px;
    }
    .results-bar strong { color: var(--text); }
    .results-bar-right { display: flex; align-items: center; gap: 12px; }
    #clear-btn {
      background: none;
      border: none;
      color: var(--fes-red);
      cursor: pointer;
      font-size: 13px;
      font-weight: 500;
      display: none;
      padding: 4px 8px;
      border-radius: 6px;
    }
    #clear-btn:hover { background: #ffeaea; }

    /* ── Exclusive toggle ── */
    #exclusive-wrap {
      display: none;
      align-items: center;
      gap: 7px;
      font-size: 13px;
      font-weight: 500;
      color: var(--text-muted);
      cursor: pointer;
      user-select: none;
    }
    #exclusive-wrap.visible { display: flex; }
    #exclusive-wrap:hover { color: var(--text); }
    .toggle-track {
      width: 34px; height: 18px;
      background: var(--border);
      border-radius: 999px;
      position: relative;
      transition: background 0.2s;
      flex-shrink: 0;
    }
    .toggle-thumb {
      position: absolute;
      top: 2px; left: 2px;
      width: 14px; height: 14px;
      background: white;
      border-radius: 50%;
      box-shadow: 0 1px 3px rgba(0,0,0,0.25);
      transition: transform 0.2s;
    }
    #exclusive-wrap.on .toggle-track { background: var(--active-cat-color, var(--fes-mid)); }
    #exclusive-wrap.on .toggle-thumb { transform: translateX(16px); }

    /* ── Grid ── */
    .grid {
      max-width: 960px;
      margin: 16px auto 40px;
      padding: 0 24px;
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
      gap: 18px;
    }

    /* ── Card ── */
    .card {
      background: var(--card-bg);
      border-radius: var(--radius);
      border: 1px solid var(--border);
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      box-shadow: var(--shadow);
      transition: transform 0.15s, box-shadow 0.15s;
    }
    .card:hover {
      transform: translateY(-2px);
      box-shadow: 0 6px 20px rgba(0,0,0,0.11);
    }

    .card-cats {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
    }
    .cat-tag {
      display: inline-block;
      padding: 3px 10px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: white;
    }
    .cat-tag-none {
      background: #ccc;
      color: #666;
    }

    .card-title {
      font-size: 15px;
      font-weight: 700;
      line-height: 1.4;
      color: var(--fes-navy);
    }
    .card-author {
      font-size: 13px;
      color: var(--text-muted);
      font-style: italic;
    }
    .card-desc {
      font-size: 13px;
      color: #555;
      line-height: 1.5;
      flex: 1;
    }
    .card-desc.hidden { display: none; }

    .card-actions {
      display: flex;
      gap: 8px;
      margin-top: 4px;
      flex-wrap: wrap;
    }
    .btn {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 7px 14px;
      border-radius: 7px;
      font-size: 13px;
      font-weight: 600;
      text-decoration: none;
      transition: all 0.15s;
      border: none;
      cursor: pointer;
    }
    .btn-primary {
      background: var(--fes-mid);
      color: white;
    }
    .btn-primary:hover { background: var(--fes-dark); }
    .btn-secondary {
      background: var(--bg);
      color: var(--text-muted);
      border: 1px solid var(--border);
    }
    .btn-secondary:hover { background: #e8ecf0; color: var(--text); }

    /* ── Empty state ── */
    .empty {
      text-align: center;
      padding: 60px 20px;
      color: var(--text-muted);
      grid-column: 1 / -1;
    }
    .empty h3 { font-size: 20px; margin-bottom: 8px; color: var(--text); }
    .empty p { font-size: 14px; }

    /* ── Footer ── */
    footer {
      background: var(--fes-dark);
      color: rgba(255,255,255,0.5);
      text-align: center;
      padding: 20px 24px;
      font-size: 12px;
      line-height: 1.8;
    }
    footer a { color: rgba(255,255,255,0.7); text-decoration: none; }
    footer a:hover { color: white; }

    @media (max-width: 600px) {
      .grid { grid-template-columns: 1fr; }
      .controls { padding: 16px; }
    }
  </style>
</head>
<body>

<header>
  <div class="header-logo">Friedrich-Ebert-Stiftung · Colombia</div>
  <h1>Buscador de Publicaciones</h1>
  <p>${data.total} publicaciones · Actualizado: ${scrapedAt}</p>
  <div class="red-line"></div>
</header>

<datalist id="authors-list">
  ${authorList.map(a => `<option value="${a.replace(/"/g, '&quot;')}"></option>`).join('\n  ')}
</datalist>

<div class="controls">
  <div class="search-row">
    <div class="search-field">
      <span class="search-icon">🔍</span>
      <input id="search" type="search" placeholder="Buscar por título o descripción…" autocomplete="off">
    </div>
    <div class="search-field" id="author-field">
      <span class="search-icon">✍</span>
      <input id="author-search" type="search" list="authors-list" placeholder="Buscar por autor…" autocomplete="off">
    </div>
  </div>
  <div class="filters" id="filters">
    <button class="filter-btn active" data-cat="">
      Todas <span class="filter-count">${data.total}</span>
    </button>
    ${categories.map(cat => `
    <button class="filter-btn" data-cat="${cat}" style="--cat-color:${CATEGORY_COLORS[cat] || '#555'}">
      ${CATEGORY_LABELS[cat] || cat} <span class="filter-count">${catCounts[cat] || 0}</span>
    </button>`).join('')}
  </div>
</div>

<div class="results-bar">
  <span id="results-count"></span>
  <div class="results-bar-right">
    <div id="exclusive-wrap" onclick="toggleExclusive()" title="Mostrar solo publicaciones que pertenecen únicamente a esta categoría">
      <div class="toggle-track"><div class="toggle-thumb"></div></div>
      Solo en esta categoría <span id="exclusive-count" style="opacity:0.6;font-weight:400"></span>
    </div>
    <button id="clear-btn" onclick="clearFilters()">✕ Limpiar filtros</button>
  </div>
</div>

<div class="grid" id="grid"></div>

<footer>
  Datos obtenidos de <a href="https://colombia.fes.de/publicaciones.html" target="_blank">colombia.fes.de/publicaciones.html</a><br>
  Las categorías son asignadas automáticamente por coincidencia de palabras clave.
</footer>

<script>
const COLORS = ${JSON.stringify(CATEGORY_COLORS)};
const LABELS = ${JSON.stringify(CATEGORY_LABELS)};
const ALL_PUBS = ${dataJson};
const ALL_AUTHORS = ${authorsJson};

let activeCategory = '';
let searchQuery = '';
let authorQuery = '';
let exclusiveMode = false;

function normalize(str) {
  return (str || '').normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLowerCase();
}

function render() {
  const grid = document.getElementById('grid');
  const q = normalize(searchQuery);
  const aq = normalize(authorQuery);

  const filtered = ALL_PUBS.filter(pub => {
    if (activeCategory && !pub.categories.includes(activeCategory)) return false;
    if (exclusiveMode && activeCategory && pub.categories.length !== 1) return false;
    if (aq && !normalize(pub.author).includes(aq)) return false;
    if (!q) return true;
    return (
      normalize(pub.title).includes(q) ||
      normalize(pub.description).includes(q)
    );
  });

  document.getElementById('results-count').innerHTML =
    filtered.length === ALL_PUBS.length
      ? \`<strong>\${filtered.length}</strong> publicaciones\`
      : \`<strong>\${filtered.length}</strong> de \${ALL_PUBS.length} publicaciones\`;

  const clearBtn = document.getElementById('clear-btn');
  clearBtn.style.display = (activeCategory || searchQuery || authorQuery || exclusiveMode) ? 'inline-block' : 'none';

  // Exclusive toggle visibility, state and count
  const excWrap = document.getElementById('exclusive-wrap');
  excWrap.classList.toggle('visible', !!activeCategory);
  excWrap.classList.toggle('on', exclusiveMode);
  if (activeCategory) {
    excWrap.style.setProperty('--active-cat-color', COLORS[activeCategory] || 'var(--fes-mid)');
    const exclusiveCount = ALL_PUBS.filter(p => p.categories.length === 1 && p.categories[0] === activeCategory).length;
    document.getElementById('exclusive-count').textContent = '(' + exclusiveCount + ')';
  }

  // Highlight author field when active
  document.getElementById('author-field').classList.toggle('author-active', !!authorQuery);

  if (filtered.length === 0) {
    const emptyMsg = exclusiveMode && activeCategory
      ? \`Ninguna publicación pertenece <em>únicamente</em> a la categoría <strong>\${LABELS[activeCategory]}</strong> — todas aparecen también en otras categorías.\`
      : 'No se encontraron publicaciones para esta búsqueda.';
    grid.innerHTML = \`<div class="empty">
      <h3>Sin resultados</h3>
      <p>\${emptyMsg}</p>
    </div>\`;
    return;
  }

  grid.innerHTML = filtered.map(pub => {
    const cats = pub.categories.length
      ? pub.categories.map(c =>
          \`<span class="cat-tag" style="background:\${COLORS[c] || '#888'}">\${LABELS[c] || c}</span>\`
        ).join('')
      : '<span class="cat-tag cat-tag-none">Sin categoría</span>';

    const desc = pub.description
      ? \`<p class="card-desc">\${escHtml(pub.description)}</p>\`
      : '';

    return \`<div class="card">
      <div class="card-cats">\${cats}</div>
      <div class="card-title">\${escHtml(pub.title)}</div>
      \${pub.author ? \`<div class="card-author">\${escHtml(pub.author)}</div>\` : ''}
      \${desc}
      <div class="card-actions">
        <a class="btn btn-primary" href="\${pub.link}" target="_blank" rel="noopener">Ver publicación</a>
        <a class="btn btn-secondary" href="\${pub.downloadLink}" target="_blank" rel="noopener">⬇ PDF</a>
      </div>
    </div>\`;
  }).join('');
}

function escHtml(str) {
  return (str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function toggleExclusive() {
  exclusiveMode = !exclusiveMode;
  render();
}

function clearFilters() {
  activeCategory = '';
  searchQuery = '';
  authorQuery = '';
  exclusiveMode = false;
  document.getElementById('search').value = '';
  document.getElementById('author-search').value = '';
  document.querySelectorAll('.filter-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.cat === '');
  });
  render();
}

// Filter buttons
document.getElementById('filters').addEventListener('click', e => {
  const btn = e.target.closest('.filter-btn');
  if (!btn) return;
  if (btn.dataset.cat !== activeCategory) exclusiveMode = false;
  activeCategory = btn.dataset.cat;
  document.querySelectorAll('.filter-btn').forEach(b => {
    b.classList.toggle('active', b === btn);
    if (b.dataset.cat && b.classList.contains('active')) {
      b.style.background = COLORS[b.dataset.cat] || '#555';
    } else if (b.dataset.cat) {
      b.style.background = '';
      b.style.color = '';
    }
  });
  render();
});

// Text search
let searchTimeout;
document.getElementById('search').addEventListener('input', e => {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => {
    searchQuery = e.target.value.trim();
    render();
  }, 200);
});

// Author search
let authorTimeout;
document.getElementById('author-search').addEventListener('input', e => {
  clearTimeout(authorTimeout);
  authorTimeout = setTimeout(() => {
    authorQuery = e.target.value.trim();
    render();
  }, 200);
});

// Init
render();
</script>
</body>
</html>`;

fs.writeFileSync('./index.html', html, 'utf8');
console.log(`index.html generated (${Math.round(fs.statSync('./index.html').size / 1024)} KB)`);
