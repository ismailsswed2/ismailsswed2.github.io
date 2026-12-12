'use strict';

/* =========================================================================
   WohnungsFinder
   - Wohnungen aus allen Quellen in einer Liste (Feed + eigene Einträge)
   - Filter, Sortierung, Suchprofile
   - Merkliste mit Status + Notizen (localStorage), Export/Import
   - Direkt-Suche auf allen großen Portalen mit übergebenen Filtern
   ========================================================================= */

const STORE = {
  own: 'wf_own_v1',
  saved: 'wf_saved_v1',
  filters: 'wf_filters_v1',
  searches: 'wf_searches_v1',
  view: 'wf_view_v1',
};

const STATES = [
  ['', 'automatisch / ganz Deutschland'],
  ['baden-wuerttemberg', 'Baden-Württemberg'], ['bayern', 'Bayern'], ['berlin', 'Berlin'],
  ['brandenburg', 'Brandenburg'], ['bremen', 'Bremen'], ['hamburg', 'Hamburg'], ['hessen', 'Hessen'],
  ['mecklenburg-vorpommern', 'Mecklenburg-Vorpommern'], ['niedersachsen', 'Niedersachsen'],
  ['nordrhein-westfalen', 'Nordrhein-Westfalen'], ['rheinland-pfalz', 'Rheinland-Pfalz'],
  ['saarland', 'Saarland'], ['sachsen', 'Sachsen'], ['sachsen-anhalt', 'Sachsen-Anhalt'],
  ['schleswig-holstein', 'Schleswig-Holstein'], ['thueringen', 'Thüringen'],
];

// Genaue Orts-Codes der Portale (aus echten Such-URLs übernommen)
const CITY_EXTRA = {
  Berlin: { ka: 'l3331', iw: 'berlin/berlin-10115/ad08de8634' },
};

// [Name, Bundesland-Slug, WG-Gesucht-Stadt-ID (falls bekannt)]
const CITIES = [
  ['Berlin', 'berlin', 8], ['Hamburg', 'hamburg', 55], ['München', 'bayern', 90], ['Köln', 'nordrhein-westfalen', 73],
  ['Frankfurt am Main', 'hessen', 41], ['Stuttgart', 'baden-wuerttemberg', 124], ['Düsseldorf', 'nordrhein-westfalen', 30],
  ['Leipzig', 'sachsen', 77], ['Dortmund', 'nordrhein-westfalen'], ['Essen', 'nordrhein-westfalen'], ['Bremen', 'bremen', 17],
  ['Dresden', 'sachsen', 27], ['Hannover', 'niedersachsen', 57], ['Nürnberg', 'bayern', 96], ['Duisburg', 'nordrhein-westfalen'],
  ['Bochum', 'nordrhein-westfalen'], ['Wuppertal', 'nordrhein-westfalen'], ['Bielefeld', 'nordrhein-westfalen'],
  ['Bonn', 'nordrhein-westfalen', 13], ['Münster', 'nordrhein-westfalen', 91], ['Mannheim', 'baden-wuerttemberg'],
  ['Karlsruhe', 'baden-wuerttemberg', 68], ['Augsburg', 'bayern'], ['Wiesbaden', 'hessen'],
  ['Mönchengladbach', 'nordrhein-westfalen'], ['Gelsenkirchen', 'nordrhein-westfalen'], ['Aachen', 'nordrhein-westfalen', 1],
  ['Braunschweig', 'niedersachsen'], ['Kiel', 'schleswig-holstein'], ['Chemnitz', 'sachsen'], ['Halle (Saale)', 'sachsen-anhalt'],
  ['Magdeburg', 'sachsen-anhalt'], ['Freiburg im Breisgau', 'baden-wuerttemberg', 39], ['Krefeld', 'nordrhein-westfalen'],
  ['Mainz', 'rheinland-pfalz', 84], ['Lübeck', 'schleswig-holstein'], ['Erfurt', 'thueringen'], ['Oberhausen', 'nordrhein-westfalen'],
  ['Rostock', 'mecklenburg-vorpommern'], ['Kassel', 'hessen'], ['Hagen', 'nordrhein-westfalen'], ['Potsdam', 'brandenburg'],
  ['Saarbrücken', 'saarland'], ['Hamm', 'nordrhein-westfalen'], ['Ludwigshafen am Rhein', 'rheinland-pfalz'],
  ['Oldenburg', 'niedersachsen'], ['Osnabrück', 'niedersachsen'], ['Leverkusen', 'nordrhein-westfalen'], ['Darmstadt', 'hessen', 23],
  ['Heidelberg', 'baden-wuerttemberg', 59], ['Solingen', 'nordrhein-westfalen'], ['Regensburg', 'bayern'], ['Würzburg', 'bayern'],
  ['Ingolstadt', 'bayern'], ['Ulm', 'baden-wuerttemberg'], ['Heilbronn', 'baden-wuerttemberg'], ['Göttingen', 'niedersachsen', 49],
  ['Wolfsburg', 'niedersachsen'], ['Pforzheim', 'baden-wuerttemberg'], ['Offenbach am Main', 'hessen'], ['Bremerhaven', 'bremen'],
  ['Jena', 'thueringen'], ['Trier', 'rheinland-pfalz'], ['Erlangen', 'bayern'], ['Koblenz', 'rheinland-pfalz'],
  ['Siegen', 'nordrhein-westfalen'], ['Paderborn', 'nordrhein-westfalen'], ['Konstanz', 'baden-wuerttemberg'],
  ['Tübingen', 'baden-wuerttemberg'], ['Bamberg', 'bayern'], ['Passau', 'bayern'], ['Flensburg', 'schleswig-holstein'],
  ['Schwerin', 'mecklenburg-vorpommern'], ['Cottbus', 'brandenburg'], ['Weimar', 'thueringen'], ['Marburg', 'hessen'], ['Gießen', 'hessen'],
].map(([name, state, wg]) => ({ name, state, wg, ...(CITY_EXTRA[name] || {}) }));

const FEATURES = [
  ['balkon', 'Balkon/Terrasse'], ['ebk', 'Einbauküche'], ['aufzug', 'Aufzug'], ['garten', 'Garten'],
  ['haustiere', 'Haustiere ok'], ['stellplatz', 'Stellplatz'], ['barrierefrei', 'Barrierefrei'],
  ['altbau', 'Altbau'], ['neubau', 'Neubau'], ['wbs', 'WBS'],
];
const FEATURE_LABEL = Object.fromEntries(FEATURES);

const TYPES = { wohnung: 'Wohnung', wg: 'WG-Zimmer', moebliert: 'Möbliert' };
const TYPE_ICON = { wohnung: '🏢', wg: '🛏️', moebliert: '🛋️' };

const STATUSES = [
  ['gemerkt', 'Gemerkt', '#94a3b8'],
  ['angefragt', 'Angefragt', '#3b82f6'],
  ['besichtigung', 'Besichtigung', '#f59e0b'],
  ['beworben', 'Beworben', '#8b5cf6'],
  ['zusage', 'Zusage 🎉', '#10b981'],
  ['abgesagt', 'Abgesagt', '#ef4444'],
];
const STATUS_MAP = Object.fromEntries(STATUSES.map(([k, l, c]) => [k, { label: l, color: c }]));

/* ---------------- Hilfsfunktionen ---------------- */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function safeUrl(u) {
  try {
    const url = new URL(u);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : '';
  } catch { return ''; }
}

const norm = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss').trim();

function translit(s) {
  return String(s).replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/Ä/g, 'Ae')
    .replace(/Ö/g, 'Oe').replace(/Ü/g, 'Ue').replace(/ß/g, 'ss');
}
const slug = (s) => translit(String(s).toLowerCase()).replace(/[()]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const num = (v) => (v === '' || v == null || isNaN(+v) ? null : +v);
const fmtEuro = (n) => n == null ? '–' : new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n);
const fmtNum = (n, d = 0) => new Intl.NumberFormat('de-DE', { maximumFractionDigits: d }).format(n);

function timeAgo(ts) {
  const d = Math.floor((Date.now() - ts) / 86400000);
  if (d <= 0) return 'heute';
  if (d === 1) return 'gestern';
  if (d < 7) return `vor ${d} Tagen`;
  if (d < 30) return `vor ${Math.floor(d / 7)} Woche${d >= 14 ? 'n' : ''}`;
  return new Date(ts).toLocaleDateString('de-DE');
}

const load = (k, fallback) => { try { return JSON.parse(localStorage.getItem(k)) ?? fallback; } catch { return fallback; } };
const persist = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { toast('Speichern fehlgeschlagen (Speicher voll?)'); } };

const uid = () => 'own-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

function findCity(name) {
  const n = norm(name);
  if (!n) return null;
  return CITIES.find((c) => norm(c.name) === n) || CITIES.find((c) => norm(c.name).startsWith(n) && n.length >= 4) || null;
}

let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
}

/* ---------------- Quellen / Portale ---------------- */

const google = (q) => 'https://www.google.com/search?q=' + encodeURIComponent(q);

function roomsText(f) { return f.roomsMin ? `${fmtNum(f.roomsMin, 1)} Zimmer` : ''; }
function typeWord(f) { return f.type === 'wg' ? 'WG Zimmer' : f.type === 'moebliert' ? 'möblierte Wohnung' : 'Wohnung'; }

function siteSearch(domain, f) {
  return google(`site:${domain} ${typeWord(f)} mieten ${f.city || ''} ${roomsText(f)} ${f.q || ''}`.replace(/\s+/g, ' ').trim());
}

const SOURCES = {
  is24: {
    name: 'ImmoScout24', short: 'IS24', color: '#0f9d8a', domains: ['immobilienscout24.de'],
    desc: 'Größtes Immobilienportal in Deutschland.',
    support: 'Stadt, Preis, Zimmer, Fläche, Balkon/EBK/Aufzug/Garten',
    build(f, city) {
      const state = f.state || city?.state || '';
      let path = '/Suche/de/';
      if (state) {
        path += state + '/';
        const isCityState = ['berlin', 'hamburg', 'bremen'].includes(state) && (!f.city || norm(f.city) === state);
        if (isCityState) path += state + '/';
        else if (f.city) path += slug(city?.name || f.city) + '/';
      }
      path += 'wohnung-mieten';
      const p = new URLSearchParams();
      if (f.priceMin || f.priceMax) { p.set('price', `${f.priceMin ? f.priceMin + '.0' : ''}-${f.priceMax ? f.priceMax + '.0' : ''}`); p.set('pricetype', 'calculatedtotalrent'); }
      if (f.roomsMin || f.roomsMax) p.set('numberofrooms', `${f.roomsMin ? (+f.roomsMin).toFixed(1) : ''}-${f.roomsMax ? (+f.roomsMax).toFixed(1) : ''}`);
      if (f.areaMin || f.areaMax) p.set('livingspace', `${f.areaMin ? f.areaMin + '.0' : ''}-${f.areaMax ? f.areaMax + '.0' : ''}`);
      const eq = { balkon: 'balcony', ebk: 'builtinkitchen', aufzug: 'lift', garten: 'garden' };
      const e = f.features.map((x) => eq[x]).filter(Boolean);
      if (e.length) p.set('equipment', e.join(','));
      if (f.features.includes('haustiere')) p.set('petsallowedtypes', 'yes');
      if (!state && f.city) return siteSearch('immobilienscout24.de', f);
      const qs = p.toString();
      return 'https://www.immobilienscout24.de' + path + (qs ? '?' + qs : '');
    },
  },
  immowelt: {
    name: 'Immowelt', short: 'IW', color: '#f6b400', domains: ['immowelt.de', 'immonet.de'],
    desc: 'Großes Portal (inkl. ehemals Immonet).',
    support: 'Stadt, Preis, Zimmer, Fläche',
    build(f, city) {
      if (city?.iw) {
        const price = f.priceMax ? `preis-${f.priceMin || 0}-${f.priceMax}/` : '';
        return `https://www.immowelt.de/suche/mieten/wohnung/${price}${city.iw}`;
      }
      const s = f.city ? slug(city?.name || f.city) : 'deutschland';
      const p = new URLSearchParams();
      if (f.priceMin) p.set('pmi', f.priceMin);
      if (f.priceMax) p.set('pma', f.priceMax);
      if (f.roomsMin) p.set('rmi', f.roomsMin);
      if (f.roomsMax) p.set('rma', f.roomsMax);
      if (f.areaMin) p.set('ami', f.areaMin);
      if (f.areaMax) p.set('ama', f.areaMax);
      const qs = p.toString();
      return `https://www.immowelt.de/liste/${s}/wohnungen/mieten` + (qs ? '?' + qs : '');
    },
  },
  kleinanzeigen: {
    name: 'Kleinanzeigen', short: 'KA', color: '#86b817', domains: ['kleinanzeigen.de', 'ebay-kleinanzeigen.de'],
    desc: 'Viele private Vermieter, oft ohne Provision.',
    support: 'Stadt/Stichwort, Preis',
    build(f, city) {
      const wg = f.type === 'wg';
      const cat = wg ? 's-auf-zeit-wg' : 's-wohnung-mieten';
      const catId = wg ? 'c199' : 'c203';
      const price = f.priceMin || f.priceMax ? `/preis:${f.priceMin || ''}:${f.priceMax || ''}` : '';
      const kwSlug = (t) => encodeURIComponent(t.toLowerCase()).replace(/%20/g, '-');
      if (city?.ka) {
        // Stadt über Orts-Code (z. B. Berlin = l3331), Stichwort optional
        const kw2 = [f.q, f.type === 'moebliert' ? 'möbliert' : ''].filter(Boolean).join(' ').trim();
        return `https://www.kleinanzeigen.de/${cat}/${slug(city.name)}${price}/${kw2 ? kwSlug(kw2) + '/k0' : ''}${catId}${city.ka}`;
      }
      const kw = [f.city, f.q, f.type === 'moebliert' ? 'möbliert' : ''].filter(Boolean).join(' ').trim();
      const kwPart = kw ? '/' + encodeURIComponent(kw.toLowerCase()).replace(/%20/g, '-') + '/k0' : '/';
      return `https://www.kleinanzeigen.de/${cat}${price}${kwPart}${catId}`;
    },
  },
  wggesucht: {
    name: 'WG-Gesucht', short: 'WG', color: '#e8590c', domains: ['wg-gesucht.de'],
    desc: 'WG-Zimmer, 1-Zimmer- und kleine Wohnungen, auch befristet.',
    support: 'Stadt, max. Miete, min. Fläche',
    build(f, city) {
      if (!city?.wg) return siteSearch('wg-gesucht.de', f);
      const [word, cat] = f.type === 'wg' ? ['wg-zimmer', 0] : ['wohnungen', 2];
      const name = translit(city.name).replace(/[()]/g, '').replace(/\s+/g, '-');
      const p = new URLSearchParams({ offer_filter: '1', city_id: city.wg, noDeact: '1' });
      if (f.priceMax) p.set('rMax', f.priceMax);
      if (f.areaMin) p.set('sMin', f.areaMin);
      return `https://www.wg-gesucht.de/${word}-in-${name}.${city.wg}.${cat}.1.0.html?${p}`;
    },
  },
  inberlinwohnen: {
    name: 'inberlinwohnen.de', short: 'IBW', color: '#e11d48', cityOnly: 'Berlin',
    domains: ['inberlinwohnen.de', 'degewo.de', 'gesobau.de', 'howoge.de', 'gewobag.de', 'wbm.de', 'stadtundland.de'],
    desc: 'Alle freien Wohnungen der 6 landeseigenen Berliner Gesellschaften (degewo, Gesobau, Gewobag, Howoge, Stadt und Land, WBM) – oft günstig, viele mit WBS.',
    support: 'Eigene Suche auf der Seite',
    build: () => 'https://inberlinwohnen.de/wohnungsfinder/',
  },
  wohnungsboerse: {
    name: 'Wohnungsbörse', short: 'WB', color: '#2563eb', domains: ['wohnungsboerse.net'],
    desc: 'Mietwohnungen aus vielen Quellen.', support: 'Suche über Google',
    build: (f) => siteSearch('wohnungsboerse.net', f),
  },
  ohnemakler: {
    name: 'Ohne-Makler', short: 'OM', color: '#0891b2', domains: ['ohne-makler.net'],
    desc: 'Nur private Inserate – keine Maklerprovision.', support: 'Suche über Google',
    build: (f) => siteSearch('ohne-makler.net', f),
  },
  meinestadt: {
    name: 'meinestadt.de', short: 'MS', color: '#db2777', domains: ['meinestadt.de'],
    desc: 'Lokale Wohnungsangebote nach Stadt.', support: 'Suche über Google',
    build: (f) => siteSearch('meinestadt.de', f),
  },
  wunderflats: {
    name: 'Wunderflats', short: 'WF', color: '#7c3aed', domains: ['wunderflats.com'],
    desc: 'Möblierte Wohnungen auf Zeit (ab 1 Monat).', support: 'Suche über Google',
    build: (f) => google(`site:wunderflats.com möblierte Wohnung ${f.city || ''}`.trim()),
  },
  genossenschaft: {
    name: 'Wohnungsbaugesellschaften', short: 'WBG', color: '#475569', domains: [],
    desc: 'Städtische Gesellschaften & Genossenschaften – oft günstiger, nicht auf Portalen.',
    support: 'Suche über Google',
    build: (f) => google(`${f.city || ''} Wohnungsbaugesellschaft Genossenschaft freie Wohnungen`.trim()),
  },
  other: { name: 'Sonstige', short: '•', color: '#64748b', domains: [], hidden: true },
};

function detectSource(url) {
  try {
    const host = new URL(url).hostname.replace(/^www\./, '');
    for (const [k, s] of Object.entries(SOURCES)) {
      if (s.domains.some((d) => host === d || host.endsWith('.' + d))) return k;
    }
  } catch { /* ungültig */ }
  return 'other';
}

/* ---------------- State ---------------- */

const state = {
  feed: [],
  own: load(STORE.own, []),
  saved: load(STORE.saved, {}),
  searches: load(STORE.searches, []),
  view: load(STORE.view, 'grid'),
  savedStatus: 'alle',
};

const allListings = () => [...state.own, ...state.feed];
const isSaved = (id) => Object.prototype.hasOwnProperty.call(state.saved, id);

/* ---------------- Filter lesen/setzen ---------------- */

const filterForm = $('#filterForm');

function readFilters() {
  const fd = new FormData(filterForm);
  return {
    city: (fd.get('city') || '').trim(),
    state: fd.get('state') || '',
    q: (fd.get('q') || '').trim(),
    type: fd.get('type') || 'alle',
    priceMin: num(fd.get('priceMin')), priceMax: num(fd.get('priceMax')),
    roomsMin: num(fd.get('roomsMin')), roomsMax: num(fd.get('roomsMax')),
    areaMin: num(fd.get('areaMin')), areaMax: num(fd.get('areaMax')),
    features: fd.getAll('features'),
    sources: fd.getAll('sources'),
    sort: fd.get('sort') || 'newest',
    hideDemo: fd.get('hideDemo') === 'on',
  };
}

function writeFilters(f) {
  for (const el of filterForm.elements) {
    if (!el.name) continue;
    const v = f[el.name];
    if (el.type === 'checkbox') {
      el.checked = Array.isArray(v) ? v.includes(el.value) : !!v;
    } else if (el.type === 'radio') {
      el.checked = el.value === (v || 'alle');
    } else {
      el.value = v ?? '';
    }
  }
}

const DEFAULT_FILTERS = { city: '', state: '', q: '', type: 'alle', priceMin: null, priceMax: null, roomsMin: null, roomsMax: null, areaMin: null, areaMax: null, features: [], sources: [], sort: 'newest', hideDemo: false };

function filterSummary(f) {
  const parts = [];
  if (f.city) parts.push(f.city);
  if (f.type && f.type !== 'alle') parts.push(TYPES[f.type]);
  if (f.priceMin || f.priceMax) parts.push(`${f.priceMin ? fmtEuro(f.priceMin) : '0 €'} – ${f.priceMax ? fmtEuro(f.priceMax) : '∞'}`);
  if (f.roomsMin || f.roomsMax) parts.push(`${f.roomsMin ?? 1}${f.roomsMax ? '–' + f.roomsMax : '+'} Zi.`);
  if (f.areaMin || f.areaMax) parts.push(`${f.areaMin ?? 0}${f.areaMax ? '–' + f.areaMax : '+'} m²`);
  f.features.forEach((k) => parts.push(FEATURE_LABEL[k]));
  if (f.q) parts.push(`„${f.q}“`);
  return parts;
}

function matches(item, f) {
  if (f.hideDemo && item.demo) return false;
  if (f.city) {
    const c = norm(f.city);
    if (!norm(item.city).includes(c) && !norm(item.district).includes(c)) return false;
  }
  if (f.type !== 'alle' && item.type !== f.type) return false;
  const range = (val, min, max) => {
    if (min == null && max == null) return true;
    if (val == null) return false;
    return (min == null || val >= min) && (max == null || val <= max);
  };
  if (!range(item.price, f.priceMin, f.priceMax)) return false;
  if (!range(item.rooms, f.roomsMin, f.roomsMax)) return false;
  if (!range(item.area, f.areaMin, f.areaMax)) return false;
  if (f.features.length && !f.features.every((k) => (item.features || []).includes(k))) return false;
  if (f.sources.length && !f.sources.includes(item.source)) return false;
  if (f.q) {
    const hay = norm([item.title, item.city, item.district, item.note, ...(item.features || []).map((k) => FEATURE_LABEL[k])].join(' '));
    if (!norm(f.q).split(/\s+/).every((w) => hay.includes(w))) return false;
  }
  return true;
}

const SORTERS = {
  newest: (a, b) => (b.addedAt || 0) - (a.addedAt || 0),
  priceAsc: (a, b) => (a.price ?? Infinity) - (b.price ?? Infinity),
  priceDesc: (a, b) => (b.price ?? -1) - (a.price ?? -1),
  sqmAsc: (a, b) => ppsqm(a) - ppsqm(b),
  areaDesc: (a, b) => (b.area ?? 0) - (a.area ?? 0),
  roomsDesc: (a, b) => (b.rooms ?? 0) - (a.rooms ?? 0),
};
function ppsqm(x) { return x.price && x.area ? x.price / x.area : Infinity; }

/* ---------------- Rendering: Karten ---------------- */

function listingUrl(item) {
  if (item.url) return safeUrl(item.url);
  // Beispiel-Einträge: Suche auf dem Portal für die Stadt
  const src = SOURCES[item.source] || SOURCES.is24;
  const f = { ...DEFAULT_FILTERS, city: item.city, roomsMin: item.rooms ? Math.floor(item.rooms) : null, type: item.type };
  return src.build ? src.build(f, findCity(item.city)) : '';
}

function cardHTML(item, { savedMode = false } = {}) {
  const src = SOURCES[item.source] || SOURCES.other;
  const saved = isSaved(item.id);
  const img = safeUrl(item.image);
  const url = listingUrl(item);
  const sqm = item.price && item.area ? `${fmtNum(item.price / item.area, 1)} €/m²` : '';
  const tags = (item.features || []).map((k) => FEATURE_LABEL[k] ? `<span class="tag">${esc(FEATURE_LABEL[k])}</span>` : '').join('');
  const own = item.id.startsWith('own-');
  const entry = state.saved[item.id];

  let extra = '';
  if (savedMode && entry) {
    extra = `
      <div class="saved-extra">
        <select data-action="status" aria-label="Status">
          ${STATUSES.map(([k, l]) => `<option value="${k}" ${entry.status === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}
        </select>
        <textarea data-action="note" placeholder="Notiz: Kontakt, Termin, Eindruck …">${esc(entry.note || '')}</textarea>
        <div class="saved-meta">Gespeichert ${timeAgo(entry.savedAt)}</div>
      </div>`;
  }

  return `
  <article class="card" data-id="${esc(item.id)}">
    <div class="card-media">
      ${img ? `<img src="${esc(img)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}
      <div class="placeholder" ${img ? 'style="z-index:-1"' : ''}>${TYPE_ICON[item.type] || '🏠'}</div>
      <span class="badge" style="background:${src.color}">${esc(src.name)}</span>
      ${item.demo ? '<span class="badge demo">Beispiel</span>' : ''}
      <button class="fav ${saved ? 'on' : ''}" data-action="fav" title="${saved ? 'Aus Merkliste entfernen' : 'Speichern'}" aria-pressed="${saved}">${saved ? '♥' : '♡'}</button>
    </div>
    <div class="card-body">
      <div class="price">${fmtEuro(item.price)} <small>warm${item.coldRent ? ` · ${fmtEuro(item.coldRent)} kalt` : ''}</small></div>
      <h3 class="card-title">${esc(item.title)}</h3>
      <div class="facts">
        ${item.rooms != null ? `<span><b>${fmtNum(item.rooms, 1)}</b> Zi.</span>` : ''}
        ${item.area != null ? `<span><b>${fmtNum(item.area)}</b> m²</span>` : ''}
        ${sqm ? `<span>${sqm}</span>` : ''}
        ${item.floor ? `<span>${esc(item.floor)}</span>` : ''}
      </div>
      <div class="loc">📍 ${esc([item.district, item.city].filter(Boolean).join(', '))}${item.availableFrom ? ` · frei ab ${esc(new Date(item.availableFrom).toLocaleDateString('de-DE'))}` : ''}</div>
      ${tags ? `<div class="tags">${tags}</div>` : ''}
      ${extra}
      <div class="card-actions">
        ${url ? `<a class="btn primary" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${item.demo ? 'Ähnliche suchen ↗' : 'Zum Inserat ↗'}</a>` : ''}
        ${own ? '<button class="btn" data-action="edit" title="Bearbeiten">✎</button><button class="btn danger" data-action="delete" title="Löschen">🗑</button>' : ''}
        ${savedMode ? '<button class="btn danger" data-action="unsave" title="Aus Merkliste entfernen">Entfernen</button>' : ''}
      </div>
    </div>
  </article>`;
}

function emptyHTML(icon, title, text, button = '') {
  return `<div class="empty"><div class="big">${icon}</div><h3>${title}</h3><p>${text}</p>${button}</div>`;
}

/* ---------------- Rendering: Panels ---------------- */

function renderListings() {
  const f = readFilters();
  const all = allListings();
  const list = all.filter((x) => matches(x, f)).sort(SORTERS[f.sort] || SORTERS.newest);
  const grid = $('#listingGrid');
  grid.classList.toggle('list', state.view === 'list');

  $('#countListings').textContent = list.length;
  const demoCount = list.filter((x) => x.demo).length;
  $('#resultInfo').textContent = `${list.length} von ${all.length} Wohnungen` +
    (demoCount ? ` · ${demoCount} davon Beispiele – füge echte Inserate über „+ Hinzufügen“ hinzu` : '');

  grid.innerHTML = list.length
    ? list.map((x) => cardHTML(x)).join('')
    : emptyHTML('🔍', 'Keine passenden Wohnungen', 'Lockere die Filter oder durchsuche die Portale direkt mit deinen Filtern.',
      '<button class="btn primary" data-goto="portals">Portale durchsuchen</button>');

  // aktive Filter als Pills
  const pills = [];
  const addPill = (label, reset) => pills.push(`<span class="pill">${esc(label)}<button data-reset='${esc(JSON.stringify(reset))}' aria-label="Filter entfernen">✕</button></span>`);
  if (f.city) addPill(f.city, { city: '', state: '' });
  if (f.type !== 'alle') addPill(TYPES[f.type], { type: 'alle' });
  if (f.priceMin || f.priceMax) addPill(`${f.priceMin ?? 0}–${f.priceMax ?? '∞'} €`, { priceMin: null, priceMax: null });
  if (f.roomsMin || f.roomsMax) addPill(`${f.roomsMin ?? 1}–${f.roomsMax ?? '∞'} Zi.`, { roomsMin: null, roomsMax: null });
  if (f.areaMin || f.areaMax) addPill(`${f.areaMin ?? 0}–${f.areaMax ?? '∞'} m²`, { areaMin: null, areaMax: null });
  f.features.forEach((k) => addPill(FEATURE_LABEL[k], { features: f.features.filter((x) => x !== k) }));
  f.sources.forEach((k) => addPill(SOURCES[k].name, { sources: f.sources.filter((x) => x !== k) }));
  if (f.q) addPill(`„${f.q}“`, { q: '' });
  $('#activeFilters').innerHTML = pills.join('');
  $('#activeFilterCount').textContent = pills.length ? `(${pills.length})` : '';
}

function renderPortals() {
  const f = readFilters();
  const city = findCity(f.city);
  const portalFilters = { ...f, type: f.type === 'alle' ? 'wohnung' : f.type };
  const summary = filterSummary(f);
  $('#portalSummary').innerHTML = summary.length
    ? summary.map((s) => `<span class="pill">${esc(s)}</span>`).join('')
    : '<span class="muted">Noch keine Filter gesetzt – stell links Stadt, Preis &amp; Co. ein.</span>';

  $('#portalGrid').innerHTML = Object.entries(SOURCES).filter(([, s]) => !s.hidden && (!s.cityOnly || city?.name === s.cityOnly)).map(([k, s]) => {
    const url = s.build(portalFilters, city);
    return `
    <div class="portal" style="--c:${s.color}">
      <div class="portal-head"><div class="portal-logo">${esc(s.short)}</div><h3>${esc(s.name)}</h3></div>
      <p>${esc(s.desc)}</p>
      <div class="support">Übernimmt: <b>${esc(s.support)}</b></div>
      <a class="btn primary" data-portal="${k}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">Jetzt suchen ↗</a>
    </div>`;
  }).join('');
}

function renderSaved() {
  const entries = Object.entries(state.saved);
  $('#countSaved').textContent = entries.length;

  const counts = { alle: entries.length };
  entries.forEach(([, e]) => { counts[e.status] = (counts[e.status] || 0) + 1; });
  $('#statusTabs').innerHTML = [['alle', 'Alle', '#1c1f2b'], ...STATUSES].map(([k, l, c]) =>
    `<button data-status="${k}" class="${state.savedStatus === k ? 'active' : ''}"><span class="st" style="background:${c}"></span>${esc(l)} (${counts[k] || 0})</button>`).join('');

  // aktuelle Daten bevorzugen, sonst Snapshot (falls Inserat nicht mehr existiert)
  const byId = new Map(allListings().map((x) => [x.id, x]));
  const list = entries
    .filter(([, e]) => state.savedStatus === 'alle' || e.status === state.savedStatus)
    .sort((a, b) => b[1].savedAt - a[1].savedAt)
    .map(([id, e]) => byId.get(id) || e.item)
    .filter(Boolean);

  const grid = $('#savedGrid');
  grid.classList.toggle('list', state.view === 'list');
  grid.innerHTML = list.length
    ? list.map((x) => cardHTML(x, { savedMode: true })).join('')
    : entries.length
      ? emptyHTML('📂', 'Keine Wohnungen mit diesem Status', 'Wähle oben einen anderen Status.')
      : emptyHTML('♡', 'Noch nichts gespeichert', 'Tippe auf das Herz bei einer Wohnung, um sie hier zu sammeln – mit Status und Notizen.',
        '<button class="btn primary" data-goto="listings">Wohnungen ansehen</button>');
}

function renderSearches() {
  const ul = $('#searchList');
  ul.innerHTML = state.searches.length
    ? state.searches.map((s, i) => `
      <li>
        <button class="apply" data-apply="${i}">${esc(s.name)}<small>${esc(filterSummary(s.filters).join(' · ') || 'alle Wohnungen')}</small></button>
        <button class="del" data-del="${i}" title="Löschen">✕</button>
      </li>`).join('')
    : '<li class="none">Speichere deine Filter als Profil, um sie später mit einem Klick zu laden.</li>';
}

function renderAll() {
  renderListings();
  renderPortals();
  renderSaved();
  renderSearches();
}

/* ---------------- Merkliste ---------------- */

function toggleSave(id) {
  if (isSaved(id)) {
    delete state.saved[id];
    toast('Aus Merkliste entfernt');
  } else {
    const item = allListings().find((x) => x.id === id);
    if (!item) return;
    state.saved[id] = { status: 'gemerkt', note: '', savedAt: Date.now(), item };
    toast('♥ Gespeichert');
  }
  persist(STORE.saved, state.saved);
  renderListings();
  renderSaved();
}

/* ---------------- Tabs ---------------- */

function showTab(name) {
  if (!$('#panel-' + name)) name = 'listings';
  $$('.tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === name));
  $$('.panel').forEach((p) => p.classList.toggle('active', p.id === 'panel-' + name));
  if (location.hash !== '#' + name) history.replaceState(null, '', '#' + name);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ---------------- Hinzufügen / Bearbeiten ---------------- */

const addForm = $('#addForm');

function resetAddForm() {
  addForm.reset();
  addForm.elements.id.value = '';
  $('#addTitle').textContent = 'Wohnung hinzufügen';
  $('#addSubmit').textContent = 'Wohnung hinzufügen';
  $('#cancelEdit').hidden = true;
  addForm.elements.saveNow.closest('label').hidden = false;
  $('#detectedSource').textContent = '';
}

function editListing(id) {
  const item = state.own.find((x) => x.id === id);
  if (!item) return;
  resetAddForm();
  for (const el of addForm.elements) {
    if (!el.name || el.name === 'saveNow') continue;
    if (el.name === 'features') el.checked = (item.features || []).includes(el.value);
    else if (el.name === 'note') el.value = item.note || '';
    else el.value = item[el.name] ?? '';
  }
  addForm.elements.saveNow.closest('label').hidden = true;
  $('#addTitle').textContent = 'Wohnung bearbeiten';
  $('#addSubmit').textContent = 'Änderungen speichern';
  $('#cancelEdit').hidden = false;
  updateDetected();
  showTab('add');
}

function updateDetected() {
  const url = addForm.elements.url.value;
  const k = safeUrl(url) ? detectSource(url) : null;
  $('#detectedSource').textContent = k ? (k === 'other' ? 'Quelle: Sonstige Webseite' : `✓ Erkannt: ${SOURCES[k].name}`) : '';
}

addForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const fd = new FormData(addForm);
  const url = safeUrl(fd.get('url'));
  if (!url) { toast('Bitte einen gültigen Link (https://…) angeben'); return; }
  const id = fd.get('id') || uid();
  const existing = state.own.find((x) => x.id === id);
  const item = {
    id,
    url,
    source: detectSource(url),
    title: fd.get('title').trim(),
    city: fd.get('city').trim(),
    district: fd.get('district').trim(),
    price: num(fd.get('price')),
    coldRent: num(fd.get('coldRent')),
    rooms: num(fd.get('rooms')),
    area: num(fd.get('area')),
    floor: fd.get('floor').trim(),
    availableFrom: fd.get('availableFrom') || '',
    type: fd.get('type'),
    image: safeUrl(fd.get('image')),
    features: fd.getAll('features'),
    note: fd.get('note').trim(),
    addedAt: existing?.addedAt || Date.now(),
  };

  if (existing) {
    Object.assign(existing, item);
    if (state.saved[id]) state.saved[id].item = existing;
    toast('Änderungen gespeichert');
  } else {
    const dupe = state.own.find((x) => x.url === url);
    if (dupe && !confirm('Dieses Inserat ist schon in deiner Liste. Trotzdem nochmal hinzufügen?')) return;
    state.own.unshift(item);
    if (fd.get('saveNow') === 'on') {
      state.saved[id] = { status: 'gemerkt', note: item.note, savedAt: Date.now(), item };
    }
    toast('Wohnung hinzugefügt');
  }
  persist(STORE.own, state.own);
  persist(STORE.saved, state.saved);
  resetAddForm();
  renderAll();
  showTab(existing ? 'listings' : (fd.get('saveNow') === 'on' ? 'saved' : 'listings'));
});

addForm.elements.url.addEventListener('input', updateDetected);
$('#cancelEdit').addEventListener('click', () => { resetAddForm(); showTab('listings'); });

/* ---------------- Events ---------------- */

// Karten-Aktionen (Listen + Merkliste)
document.addEventListener('click', (e) => {
  const goto = e.target.closest('[data-goto]');
  if (goto) { showTab(goto.dataset.goto); return; }

  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const card = btn.closest('.card');
  const id = card?.dataset.id;
  if (!id) return;
  switch (btn.dataset.action) {
    case 'fav': toggleSave(id); break;
    case 'unsave': toggleSave(id); break;
    case 'edit': editListing(id); break;
    case 'delete':
      if (!confirm('Diese Wohnung wirklich löschen?')) return;
      state.own = state.own.filter((x) => x.id !== id);
      delete state.saved[id];
      persist(STORE.own, state.own);
      persist(STORE.saved, state.saved);
      renderAll();
      toast('Gelöscht');
      break;
  }
});

// Status + Notizen in der Merkliste
let noteTimer;
$('#savedGrid').addEventListener('change', (e) => {
  if (e.target.dataset.action !== 'status') return;
  const id = e.target.closest('.card').dataset.id;
  state.saved[id].status = e.target.value;
  persist(STORE.saved, state.saved);
  renderSaved();
  toast(`Status: ${STATUS_MAP[e.target.value].label}`);
});
$('#savedGrid').addEventListener('input', (e) => {
  if (e.target.dataset.action !== 'note') return;
  const id = e.target.closest('.card').dataset.id;
  state.saved[id].note = e.target.value;
  clearTimeout(noteTimer);
  noteTimer = setTimeout(() => persist(STORE.saved, state.saved), 400);
});
$('#statusTabs').addEventListener('click', (e) => {
  const b = e.target.closest('[data-status]');
  if (!b) return;
  state.savedStatus = b.dataset.status;
  renderSaved();
});

// Tabs
$$('.tab').forEach((t) => t.addEventListener('click', () => showTab(t.dataset.tab)));
window.addEventListener('hashchange', () => showTab(location.hash.slice(1)));

// Filter
let filterTimer;
function onFilterChange() {
  clearTimeout(filterTimer);
  filterTimer = setTimeout(() => {
    persist(STORE.filters, readFilters());
    renderListings();
    renderPortals();
  }, 120);
}
filterForm.addEventListener('input', onFilterChange);
filterForm.addEventListener('change', onFilterChange);
filterForm.addEventListener('submit', (e) => e.preventDefault());
filterForm.elements.city.addEventListener('change', () => {
  const c = findCity(filterForm.elements.city.value);
  filterForm.elements.state.value = c ? c.state : '';
  onFilterChange();
});

$('#resetFilters').addEventListener('click', () => { writeFilters(DEFAULT_FILTERS); onFilterChange(); });

$('#activeFilters').addEventListener('click', (e) => {
  const b = e.target.closest('[data-reset]');
  if (!b) return;
  writeFilters({ ...readFilters(), ...JSON.parse(b.dataset.reset) });
  onFilterChange();
});

// Suchprofile
$('#saveSearch').addEventListener('click', () => {
  const f = readFilters();
  const suggestion = filterSummary(f).slice(0, 3).join(', ') || 'Meine Suche';
  const name = prompt('Name für dieses Suchprofil:', suggestion);
  if (!name) return;
  state.searches.unshift({ name: name.trim().slice(0, 60), filters: f, createdAt: Date.now() });
  persist(STORE.searches, state.searches);
  renderSearches();
  toast('Suchprofil gespeichert');
});
$('#searchList').addEventListener('click', (e) => {
  const a = e.target.closest('[data-apply]');
  const d = e.target.closest('[data-del]');
  if (a) {
    writeFilters({ ...DEFAULT_FILTERS, ...state.searches[+a.dataset.apply].filters });
    onFilterChange();
    closeFilters();
    toast('Suchprofil geladen');
  } else if (d) {
    state.searches.splice(+d.dataset.del, 1);
    persist(STORE.searches, state.searches);
    renderSearches();
  }
});

// Alle Portale öffnen
$('#openAllPortals').addEventListener('click', () => {
  const links = $$('#portalGrid a[data-portal]');
  let blocked = 0;
  links.forEach((a) => { if (!window.open(a.href, '_blank', 'noopener')) blocked++; });
  if (blocked) toast('Pop-ups blockiert – bitte für diese Seite erlauben');
});

// Ansicht
$$('[data-view]').forEach((b) => b.addEventListener('click', () => {
  state.view = b.dataset.view;
  persist(STORE.view, state.view);
  $$('[data-view]').forEach((x) => x.classList.toggle('active', x === b));
  renderListings();
  renderSaved();
}));

// Export / Import
$('#exportBtn').addEventListener('click', () => {
  const data = { app: 'WohnungsFinder', version: 1, exportedAt: new Date().toISOString(), saved: state.saved, own: state.own, searches: state.searches };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `wohnungen-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});
$('#importFile').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!data || typeof data !== 'object' || data.app !== 'WohnungsFinder') throw new Error('format');
    const ownIds = new Set(state.own.map((x) => x.id));
    let added = 0;
    (Array.isArray(data.own) ? data.own : []).forEach((x) => {
      if (x && x.id && !ownIds.has(x.id)) { x.url = safeUrl(x.url); x.image = safeUrl(x.image); state.own.push(x); added++; }
    });
    Object.entries(data.saved || {}).forEach(([id, entry]) => {
      if (!state.saved[id] && entry && typeof entry === 'object') { state.saved[id] = entry; added++; }
    });
    (Array.isArray(data.searches) ? data.searches : []).forEach((s) => {
      if (s?.name && !state.searches.some((x) => x.name === s.name)) state.searches.push(s);
    });
    persist(STORE.own, state.own);
    persist(STORE.saved, state.saved);
    persist(STORE.searches, state.searches);
    renderAll();
    toast(`Import erfolgreich (${added} Einträge)`);
  } catch {
    toast('Datei konnte nicht importiert werden');
  }
});

// Mobile Filter-Drawer
function openFilters() { $('#filters').classList.add('open'); $('#backdrop').classList.add('show'); }
function closeFilters() { $('#filters').classList.remove('open'); $('#backdrop').classList.remove('show'); }
$('#openFilters').addEventListener('click', openFilters);
$('#closeFilters').addEventListener('click', closeFilters);
$('#backdrop').addEventListener('click', closeFilters);

/* ---------------- Init ---------------- */

function buildStaticUI() {
  $('#cityList').innerHTML = CITIES.map((c) => `<option value="${esc(c.name)}">`).join('');
  $('#stateSelect').innerHTML = STATES.map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join('');

  // "Alle" als zusätzliche Art im Filter
  $('#typeSeg').insertAdjacentHTML('afterbegin', '<label><input type="radio" name="type" value="alle"><span>Alle</span></label>');

  const chip = (name, value, label) => `<label class="chip"><input type="checkbox" name="${name}" value="${value}"><span>${esc(label)}</span></label>`;
  $('#featureChips').innerHTML = FEATURES.map(([k, l]) => chip('features', k, l)).join('');
  $('#addFeatureChips').innerHTML = FEATURES.map(([k, l]) => chip('features', k, l)).join('');
  $('#sourceChips').innerHTML = Object.entries(SOURCES)
    .filter(([k]) => k !== 'genossenschaft')
    .map(([k, s]) => chip('sources', k, s.name)).join('');

  $$('[data-view]').forEach((b) => b.classList.toggle('active', b.dataset.view === state.view));
}

// Filter per Link vorbelegen, z. B. ?city=Berlin&priceMax=750#portals
function filtersFromUrl() {
  const p = new URLSearchParams(location.search);
  const out = {};
  for (const k of ['city', 'q', 'type']) if (p.get(k)) out[k] = p.get(k);
  for (const k of ['priceMin', 'priceMax', 'roomsMin', 'roomsMax', 'areaMin', 'areaMax']) if (num(p.get(k)) != null) out[k] = num(p.get(k));
  if (p.get('features')) out.features = p.get('features').split(',').filter((x) => FEATURE_LABEL[x]);
  if (out.city) out.state = findCity(out.city)?.state || '';
  return out;
}

async function loadFeed() {
  try {
    const res = await fetch('data/wohnungen.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(res.status);
    const data = await res.json();
    const now = Date.now();
    state.feed = (Array.isArray(data.listings) ? data.listings : []).map((x) => ({
      ...x,
      url: x.url ? safeUrl(x.url) : '',
      image: safeUrl(x.image),
      addedAt: x.addedAt ? Date.parse(x.addedAt) : now - (x.daysAgo || 0) * 86400000 - (x.hoursAgo || 0) * 3600000,
    }));
  } catch (err) {
    console.warn('Feed konnte nicht geladen werden:', err);
    state.feed = [];
  }
}

(async function init() {
  buildStaticUI();
  writeFilters({ ...DEFAULT_FILTERS, ...load(STORE.filters, {}), ...filtersFromUrl() });
  showTab(location.hash.slice(1) || 'listings');
  renderAll();
  await loadFeed();
  renderAll();
})();
