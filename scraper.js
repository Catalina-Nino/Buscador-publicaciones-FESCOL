#!/usr/bin/env node
// Scraper for FES Colombia publications
// Crawls all pages following the "next" pagination link and saves to data.json

const https = require('https');
const fs = require('fs');

const BASE_URL = 'https://colombia.fes.de';
const START_PATH = '/publicaciones.html';
const OUTPUT_FILE = './data.json';

// Keyword-based category classification
const CATEGORIES = {
  paz: ['paz', 'acuerdo de paz', 'reconciliación', 'reconciliacion', 'posconflicto', 'cese al fuego', 'negociación de paz', 'negociacion de paz', 'proceso de paz', 'peacebuilding', 'pacificación', 'pacificacion', 'resolución de conflictos', 'resolucion de conflictos', 'comisión de la verdad', 'comision de la verdad', 'transición', 'transicion'],
  seguridad: ['seguridad', 'security', 'violencia', 'crimen organizado', 'criminalidad', 'delincuencia', 'policía', 'policia', 'fuerzas armadas', 'ejército', 'ejercito', 'milicia', 'paramilitar', 'guerrilla', 'FARC', 'ELN', 'orden público', 'inseguridad', 'conflicto armado'],
  drogas: ['droga', 'narcotráfico', 'narcotrafico', 'narcótico', 'narcotico', 'coca', 'cocaína', 'cocaina', 'ilícito', 'ilicito', 'cultivo ilícito', 'cultivo ilicito', 'estupefaciente', 'psicoactivo', 'heroína', 'heroina', 'marihuana', 'cannabis', 'opiáceo', 'opiaceo', 'fronteras ilícitas', 'fronteras ilicitas'],
  sindicatos: ['sindicato', 'sindical', 'sindicalismo', 'sindicalista', 'central obrera', 'CGT', 'CUT', 'CTC', 'organización sindical', 'organizacion sindical', 'movimiento obrero', 'huelga', 'negociación colectiva', 'negociacion colectiva', 'convenio colectivo'],
  'derechos laborales': ['derechos laborales', 'laboral', 'trabajo digno', 'trabajo decente', 'condiciones de trabajo', 'empleo', 'empleado', 'trabajador', 'trabajadora', 'salario mínimo', 'salario minimo', 'informalidad laboral', 'precarización', 'precarizacion', 'contrato laboral', 'reforma laboral', 'explotación laboral'],
  'medio ambiente': ['medio ambiente', 'ambiental', 'ecología', 'ecologia', 'ecológico', 'ecologico', 'biodiversidad', 'recursos naturales', 'ecosistema', 'deforestación', 'deforestacion', 'contaminación', 'contaminacion', 'bosque', 'selva', 'sostenibilidad', 'sostenible', 'Escazú', 'Escazu', 'licenciamiento ambiental'],
  'transición energética': ['energía', 'energia', 'energético', 'energetico', 'transición energética', 'transicion energetica', 'energía renovable', 'energia renovable', 'carbono', 'descarbonización', 'descarbonizacion', 'cambio climático', 'cambio climatico', 'combustible fósil', 'carbón', 'petróleo', 'petroleo', 'solar', 'eólica', 'eolica', 'emisiones', 'calentamiento global', 'COP'],
  'participación política': ['participación política', 'participacion politica', 'democracia', 'democrático', 'democratico', 'electoral', 'elecciones', 'voto', 'votación', 'votacion', 'ciudadanía', 'ciudadania', 'representación política', 'representacion politica', 'partido político', 'sufragio', 'gobernanza', 'gobernabilidad'],
  'derechos humanos': ['derechos humanos', 'DDHH', 'derechos fundamentales', 'violación de derechos', 'defensor de derechos', 'defensora de derechos', 'víctima', 'victima', 'tortura', 'desaparición forzada', 'desaparicion forzada', 'desplazamiento forzado', 'refugiado', 'persecución', 'persecucion', 'impunidad', 'reparación', 'reparacion'],
  'justicia social': ['justicia social', 'desigualdad', 'equidad', 'pobreza', 'inclusión social', 'inclusion social', 'exclusión social', 'exclusion social', 'redistribución', 'redistribucion', 'vulnerabilidad', 'política social', 'politica social', 'protección social', 'proteccion social', 'bienestar social', 'desarrollo social']
};

function decodeHtml(str) {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(parseInt(n)))
    .trim();
}

function stripTags(str) {
  return str.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function classifyPublication(title, description, author) {
  const text = `${title} ${description || ''} ${author || ''}`.toLowerCase();
  const matched = [];

  for (const [category, keywords] of Object.entries(CATEGORIES)) {
    for (const kw of keywords) {
      if (text.includes(kw.toLowerCase())) {
        matched.push(category);
        break;
      }
    }
  }

  return matched;
}

function fetchUrl(url) {
  return new Promise((resolve, reject) => {
    const options = {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'es-CO,es;q=0.9,en;q=0.8',
      }
    };

    https.get(url, options, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        const redirectUrl = res.headers.location.startsWith('http')
          ? res.headers.location
          : BASE_URL + res.headers.location;
        return resolve(fetchUrl(redirectUrl));
      }

      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(data));
      res.on('error', reject);
    }).on('error', reject);
  });
}

function extractPublications(html) {
  const pubs = [];

  // Each publication is in a div.digbib-list-item
  const itemPattern = /<div[^>]*class="[^"]*digbib-list-item[^"]*"[^>]*>([\s\S]*?)(?=<div[^>]*class="[^"]*digbib-list-item[^"]*"|<\/div>\s*<\/div>\s*<nav|<ul[^>]*class="f3-widget-paginator)/gi;

  let match;
  while ((match = itemPattern.exec(html)) !== null) {
    const block = match[1];

    // Extract publication ID from link
    const idMatch = block.match(/href="https:\/\/collections\.fes\.de\/publikationen\/id\/(\d+)"/i);
    if (!idMatch) continue;
    const id = idMatch[1];

    // Author: <p class="type">...</p>
    const authorMatch = block.match(/<p[^>]*class="[^"]*type[^"]*"[^>]*>([\s\S]*?)<\/p>/i);
    const author = authorMatch ? decodeHtml(stripTags(authorMatch[1])) : '';

    // Title: <h3>...</h3>
    const titleMatch = block.match(/<h3[^>]*>([\s\S]*?)<\/h3>/i);
    const title = titleMatch ? decodeHtml(stripTags(titleMatch[1])) : '';

    // Description: <div id="additional_information_{id}_extracted">
    const descMatch = block.match(new RegExp(`id="additional_information_${id}_extracted"[^>]*>([\\s\\S]*?)<\\/div>`, 'i'));
    const description = descMatch ? decodeHtml(stripTags(descMatch[1])) : '';

    if (!title) continue;

    pubs.push({
      id,
      title,
      author,
      description,
      link: `https://collections.fes.de/publikationen/id/${id}`,
      downloadLink: `https://collections.fes.de/publikationen/download/pdf/${id}`,
      categories: classifyPublication(title, description, author)
    });
  }

  return pubs;
}

function extractNextPageUrl(html) {
  // The "next" link has text "&gt;" and contains tx_digbib...page...
  // HTML: <a href="/publicaciones.html?tx_digbib_visuallibraryquery%5Bpage%5D=N&amp;cHash=...">>&lt;</a>
  const match = html.match(/href="(\/publicaciones\.html\?[^"]*tx_digbib[^"]*)"[^>]*>\s*&gt;\s*<\/a>/i);
  if (match) {
    const path = match[1].replace(/&amp;/g, '&');
    return BASE_URL + path;
  }
  return null;
}

function getCurrentPage(html) {
  // Active page: <li class="active">N</li>
  const match = html.match(/<li[^>]*class="[^"]*active[^"]*"[^>]*>\s*(\d+)\s*<\/li>/i);
  return match ? parseInt(match[1]) : 1;
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function scrape() {
  const allPublications = [];
  let currentUrl = BASE_URL + START_PATH;
  let pageNum = 1;
  const maxPages = 60;

  console.log('Starting FES Colombia publication scraper...\n');

  while (currentUrl && pageNum <= maxPages) {
    process.stdout.write(`Fetching page ${pageNum}...`);

    let html;
    try {
      html = await fetchUrl(currentUrl);
    } catch (err) {
      console.error(`\nError fetching page ${pageNum}:`, err.message);
      break;
    }

    const actualPage = getCurrentPage(html);
    const pubs = extractPublications(html);
    process.stdout.write(` ${pubs.length} publications found (page ${actualPage})\n`);
    allPublications.push(...pubs);

    const nextUrl = extractNextPageUrl(html);
    if (!nextUrl) {
      console.log('No next page link found — reached last page.');
      break;
    }

    currentUrl = nextUrl;
    pageNum++;
    await sleep(700);
  }

  // Deduplicate by ID
  const seen = new Set();
  const unique = allPublications.filter(p => {
    if (seen.has(p.id)) return false;
    seen.add(p.id);
    return true;
  });

  console.log(`\nTotal unique publications: ${unique.length}`);

  const catCounts = {};
  for (const pub of unique) {
    if (pub.categories.length === 0) {
      catCounts['sin categoría'] = (catCounts['sin categoría'] || 0) + 1;
    }
    for (const cat of pub.categories) {
      catCounts[cat] = (catCounts[cat] || 0) + 1;
    }
  }

  console.log('\nPublications per category:');
  for (const [cat, count] of Object.entries(catCounts).sort((a, b) => b[1] - a[1])) {
    console.log(`  ${cat}: ${count}`);
  }

  const output = {
    scraped_at: new Date().toISOString(),
    total: unique.length,
    categories: Object.keys(CATEGORIES),
    publications: unique
  };

  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(output, null, 2), 'utf8');
  console.log(`\nData saved to ${OUTPUT_FILE}`);
}

scrape().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
