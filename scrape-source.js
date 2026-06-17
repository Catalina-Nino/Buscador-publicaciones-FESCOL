#!/usr/bin/env node
// Scrapes a second source URL and merges new publications into data.json

const https = require('https');
const fs = require('fs');

const BASE_URL = 'https://colombia.fes.de';
const SOURCE_PATH = '/fes-seguridad/publicaciones-sobre-fes-seguridad.html';
const OUTPUT_FILE = './data.json';

function decodeHtml(str) {
  if (!str) return '';
  return str
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ').trim();
}
function stripTags(str) { return str.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); }
function normalize(str) {
  return (str || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

// Load existing classification keywords from data.json
const existing = JSON.parse(fs.readFileSync(OUTPUT_FILE, 'utf8'));
const KEYWORDS = existing.category_keywords;

function classifyPublication(title, description, author) {
  const text = normalize(`${title} ${description || ''} ${author || ''}`);
  const matched = [];
  for (const [category, keywords] of Object.entries(KEYWORDS)) {
    for (const kw of keywords) {
      if (text.includes(normalize(kw))) { matched.push(category); break; }
    }
  }
  return matched;
}

function fetchUrl(url) {
  return new Promise((resolve, reject) => {
    https.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml',
        'Accept-Language': 'es-CO,es;q=0.9',
      }
    }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        const redir = res.headers.location.startsWith('http')
          ? res.headers.location : BASE_URL + res.headers.location;
        return resolve(fetchUrl(redir));
      }
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => resolve(data));
      res.on('error', reject);
    }).on('error', reject);
  });
}

function extractPublications(html) {
  const pubs = [];
  const itemPattern = /<div[^>]*class="[^"]*digbib-list-item[^"]*"[^>]*>([\s\S]*?)(?=<div[^>]*class="[^"]*digbib-list-item[^"]*"|<\/div>\s*<\/div>\s*<nav|<ul[^>]*class="f3-widget-paginator)/gi;
  let match;
  while ((match = itemPattern.exec(html)) !== null) {
    const block = match[1];
    const idMatch = block.match(/href="https:\/\/collections\.fes\.de\/publikationen\/id\/(\d+)"/i);
    if (!idMatch) continue;
    const id = idMatch[1];
    const authorMatch = block.match(/<p[^>]*class="[^"]*type[^"]*"[^>]*>([\s\S]*?)<\/p>/i);
    const author = authorMatch ? decodeHtml(stripTags(authorMatch[1])) : '';
    const titleMatch = block.match(/<h3[^>]*>([\s\S]*?)<\/h3>/i);
    const title = titleMatch ? decodeHtml(stripTags(titleMatch[1])) : '';
    const descMatch = block.match(new RegExp(`id="additional_information_${id}_extracted"[^>]*>([\\s\\S]*?)<\\/div>`, 'i'));
    const description = descMatch ? decodeHtml(stripTags(descMatch[1])) : '';
    if (!title) continue;
    pubs.push({
      id, title, author, description,
      link: `https://collections.fes.de/publikationen/id/${id}`,
      downloadLink: `https://collections.fes.de/publikationen/download/pdf/${id}`,
      categories: classifyPublication(title, description, author)
    });
  }
  return pubs;
}

function extractNextPageUrl(html) {
  const match = html.match(/href="(\/fes-seguridad\/publicaciones-sobre-fes-seguridad\.html\?[^"]*)"[^>]*>\s*&gt;\s*<\/a>/i);
  if (match) return BASE_URL + match[1].replace(/&amp;/g, '&');
  return null;
}

function getCurrentPage(html) {
  const m = html.match(/<li[^>]*class="[^"]*active[^"]*"[^>]*>\s*(\d+)\s*<\/li>/i);
  return m ? parseInt(m[1]) : 1;
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

async function main() {
  const scraped = [];
  let url = BASE_URL + SOURCE_PATH;
  let page = 1;

  console.log('Scraping FES Seguridad publications...\n');

  while (url && page <= 20) {
    process.stdout.write(`Page ${page}...`);
    const html = await fetchUrl(url);
    const pubs = extractPublications(html);
    process.stdout.write(` ${pubs.length} found (page ${getCurrentPage(html)})\n`);
    scraped.push(...pubs);
    const next = extractNextPageUrl(html);
    if (!next) { console.log('Last page reached.'); break; }
    url = next;
    page++;
    await sleep(700);
  }

  // Merge into existing data
  const existingById = new Map(existing.publications.map(p => [p.id, p]));
  let added = 0, skipped = 0;

  for (const pub of scraped) {
    if (existingById.has(pub.id)) {
      skipped++;
    } else {
      existingById.set(pub.id, pub);
      added++;
    }
  }

  existing.publications = Array.from(existingById.values());
  existing.total = existing.publications.length;
  existing.scraped_at = new Date().toISOString();

  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(existing, null, 2), 'utf8');

  console.log(`\nDone: ${added} new publications added, ${skipped} duplicates skipped.`);
  console.log(`Total in data.json: ${existing.total}`);
}

main().catch(e => { console.error(e); process.exit(1); });
