// Static site generator for "W porządku". Run: node build.mjs  → output in ./dist
// Upload the CONTENTS of ./dist to Hostinger's public_html.
import fs from 'node:fs';
import path from 'node:path';

/* ============ CONFIG (edit here) ============ */
const CFG = {
  SITE_URL: 'https://wporzadku.pl', // ← zmień na docelową domenę
  PROMO_ENABLED: true, // ← false = wyłącza baner oferty sezonowej
  PROMO_TEXT:
    '<strong>OFERTA SEZONOWA:</strong> Zamów sprzątanie w tym miesiącu i odbierz imienny voucher -10% na kolejną wizytę dla tego samego obiektu (można łączyć z praniem tapicerki).',
  FORM_ENDPOINT: '', // ← np. https://formspree.io/f/xxxx ; puste = fallback mailto:
  MESSENGER_URL: 'https://m.me/TWOJA_STRONA_FACEBOOK', // ← zamień na prawdziwy link
  WHATSAPP_URL: 'https://wa.me/48793550334',
  PHONE1: '793 550 334', PHONE1_TEL: '+48793550334',
  PHONE2: '880 090 136', PHONE2_TEL: '+48880090136',
  EMAIL: 'wporzadku.org@gmail.com',
  // Rabaty współpracy regularnej – wpisz wartości zamiast placeholderów
  DISC: { two: '[X%]', three: '[Y%]', four: '[Z%]' },
};

const I = {
  phone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"/></svg>',
  wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.1-1.3A10 10 0 1 0 12 2zm5.2 14.2c-.2.6-1.300 1.200-1.800 1.200-.5.100-1 .2-3.300-.7-2.800-1.200-4.600-4-4.700-4.200-.1-.2-1.100-1.500-1.100-2.800s.7-2 1-2.300c.2-.3.500-.3.700-.3h.5c.2 0 .4 0 .6.500l.8 2c.1.200.1.300 0 .5l-.3.400-.4.500c-.1.100-.3.300-.1.600.2.300.8 1.300 1.700 2.100 1.100 1 2.100 1.300 2.400 1.500.3.100.4.100.6-.1l.8-1c.2-.3.400-.2.600-.1l1.900.9c.3.100.5.200.5.300.1.200.1.800-.1 1.400z"/></svg>',
  ms: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2C6.500 2 2 6.200 2 11.500c0 3 1.400 5.600 3.700 7.300V22l3.400-1.900c.9.300 1.900.4 2.900.4 5.500 0 10-4.200 10-9.500S17.500 2 12 2zm1 12.800-2.600-2.700-5 2.700 5.500-5.800 2.600 2.700 5-2.700-5.500 5.800z"/></svg>',
  mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm9 7L4 7.500V8l8 5 8-5v-.5L12 12z"/></svg>',
  home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 2 12h3v8h5v-6h4v6h5v-8h3z"/></svg>',
  sofa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11V8a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v3a3 3 0 0 1 2 2.800V18h-2v2h-2v-2H7v2H5v-2H3v-4.200A3 3 0 0 1 4 11zm2 0h1.500a2 2 0 0 1 2 2v1h5v-1a2 2 0 0 1 2-2H18V8a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1z"/></svg>',
  office: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 21V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v4h6a1 1 0 0 1 1 1v11h-6v-5h-4v5zm4-14v2h2V7zm0 4v2h2v-2zm9 0v2h2v-2zm0 4v2h2v-2z"/></svg>',
  heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-8-5.200-8-11a4.500 4.500 0 0 1 8-2.800A4.500 4.500 0 0 1 20 10c0 5.800-8 11-8 11z"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 16.200 4.800 12l-1.400 1.400L9 19 21 7l-1.400-1.400z"/></svg>',
};

const tel = (n, t) => `<a href="tel:${t}">${n}</a>`;

/* ============ LAYOUT ============ */
const NAV_SERVICES = [
  ['/sprzatanie-mieszkan-i-domow', 'Mieszkania i domy'],
  ['/pranie-tapicerki-i-parownica', 'Pranie tapicerki i parownica'],
  ['/sprzatanie-biur', 'Biura'],
  ['/opieka', 'Opieka na zapytanie'],
];

function jsonLd(p) {
  const data = {
    '@context': 'https://schema.org',
    '@type': ['LocalBusiness', 'HomeAndConstructionBusiness'],
    '@id': CFG.SITE_URL + '/#business',
    name: 'W porządku',
    slogan: 'Zajmiemy się tym.',
    description: 'Sprzątanie mieszkań, domów i biur oraz pranie tapicerki i czyszczenie parownicą w Augustowie i okolicach (do 30 km).',
    url: CFG.SITE_URL + '/',
    telephone: ['+48793550334', '+48880090136'],
    email: CFG.EMAIL,
    priceRange: 'zł–zzł',
    address: { '@type': 'PostalAddress', addressLocality: 'Augustów', addressRegion: 'podlaskie', addressCountry: 'PL' },
    geo: { '@type': 'GeoCoordinates', latitude: 53.8437, longitude: 22.9795 },
    areaServed: { '@type': 'GeoCircle', geoMidpoint: { '@type': 'GeoCoordinates', latitude: 53.8437, longitude: 22.9795 }, geoRadius: 30000 },
    openingHours: 'Mo-Sa 08:00-18:00',
    sameAs: [CFG.MESSENGER_URL],
  };
  const out = [data];
  if (p.crumb) out.push({
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Strona główna', item: CFG.SITE_URL + '/' },
      { '@type': 'ListItem', position: 2, name: p.crumb, item: CFG.SITE_URL + p.path },
    ],
  });
  return out.map((o) => `<script type="application/ld+json">${JSON.stringify(o)}</script>`).join('\n');
}

function layout(p, body) {
  const nav = (href, label) => `<a href="${href}"${p.path === href ? ' aria-current="page"' : ''}>${label}</a>`;
  const canon = CFG.SITE_URL + (p.path === '/' ? '/' : p.path + '/');
  return `<!doctype html>
<html lang="pl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${p.title}</title>
<meta name="description" content="${p.desc}">
<link rel="canonical" href="${canon}">
<meta name="robots" content="${p.noindex ? 'noindex,follow' : 'index,follow,max-image-preview:large'}">
<meta name="theme-color" content="#0F766E">
<meta property="og:type" content="website"><meta property="og:locale" content="pl_PL">
<meta property="og:title" content="${p.title}"><meta property="og:description" content="${p.desc}">
<meta property="og:url" content="${canon}"><meta property="og:site_name" content="W porządku">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/assets/style.css">
${jsonLd(p)}
</head>
<body>
<a class="skip" href="#main">Przejdź do treści</a>
${CFG.PROMO_ENABLED ? `<div class="promo" role="note"><div class="wrap">${CFG.PROMO_TEXT}</div></div>` : ''}
<header class="hdr">
 <div class="wrap hdr-in">
  <a class="logo" href="/" aria-label="W porządku – strona główna">
   <img src="/assets/logo.svg" width="40" height="40" alt="">
   <span><b>W porządku</b><small>ZAJMIEMY SIĘ TYM.</small></span>
  </a>
  <button class="burger" aria-label="Menu" aria-expanded="false" aria-controls="menu"><span></span><span></span><span></span></button>
  <nav id="menu" class="menu" aria-label="Główna nawigacja">
   <div class="dd">
    <button class="dd-btn" aria-expanded="false" aria-haspopup="true">Usługi <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="m7 10 5 5 5-5z"/></svg></button>
    <div class="dd-list">${NAV_SERVICES.map(([h, l]) => nav(h, l)).join('')}</div>
   </div>
   ${nav('/cennik', 'Cennik i kalkulator')}
   ${nav('/kontakt', 'Kontakt')}
   <a class="hdr-phone" href="tel:${CFG.PHONE1_TEL}">${I.phone}<span>${CFG.PHONE1}</span></a>
   <a class="btn btn-sm" href="/cennik#kalkulator">Wyceń sprzątanie</a>
  </nav>
 </div>
</header>
<main id="main">
${body}
</main>
<footer class="ftr">
 <div class="wrap ftr-grid">
  <div>
   <div class="logo logo-f"><img src="/assets/logo.svg" width="36" height="36" alt=""><span><b>W porządku</b><small>ZAJMIEMY SIĘ TYM.</small></span></div>
   <p>Sprzątanie i pranie tapicerki w Augustowie i okolicach (do 30 km).</p>
  </div>
  <div><h3>Usługi</h3><ul>${NAV_SERVICES.map(([h, l]) => `<li><a href="${h}">${l}</a></li>`).join('')}<li><a href="/cennik">Cennik i kalkulator</a></li></ul></div>
  <div><h3>Kontakt</h3><ul>
   <li>${tel('+48 ' + CFG.PHONE1, CFG.PHONE1_TEL)}</li><li>${tel('+48 ' + CFG.PHONE2, CFG.PHONE2_TEL)}</li>
   <li><a href="mailto:${CFG.EMAIL}">${CFG.EMAIL}</a></li><li>Augustów i okolice (do 30 km)</li>
   <li><a href="${CFG.WHATSAPP_URL}" rel="noopener" target="_blank">WhatsApp</a> · <a href="${CFG.MESSENGER_URL}" rel="noopener" target="_blank">Messenger</a></li></ul></div>
 </div>
 <div class="wrap ftr-bot">© ${new Date().getFullYear()} W porządku · <a href="/polityka-prywatnosci">Polityka prywatności</a></div>
</footer>
<nav class="qbar" aria-label="Szybki kontakt">
 <a href="tel:${CFG.PHONE1_TEL}">${I.phone}<span>Zadzwoń</span></a>
 <a href="${CFG.WHATSAPP_URL}" target="_blank" rel="noopener">${I.wa}<span>WhatsApp</span></a>
 <a href="${CFG.MESSENGER_URL}" target="_blank" rel="noopener">${I.ms}<span>Messenger</span></a>
</nav>
<script src="/assets/app.js" defer></script>
${p.script ? `<script src="/assets/${p.script}" defer></script>` : ''}
</body>
</html>`;
}

/* ============ COMPONENTS ============ */
const rodo = (id) => `<div class="chk"><input type="checkbox" id="rodo-${id}" name="rodo" required>
<label for="rodo-${id}">Wyrażam zgodę na przetwarzanie moich danych osobowych w celu odpowiedzi na zapytanie zgodnie z <a href="/polityka-prywatnosci" target="_blank">Polityką Prywatności (RODO)</a>.</label></div>`;

const SERVICES = ['Sprzątanie mieszkania', 'Sprzątanie domu', 'Sprzątanie biura', 'Pranie tapicerki / parownica', 'Opieka / pomoc na zapytanie', 'Inne'];

function form(id, { services = SERVICES, selected = '', label = 'Metraż / opis', btn = 'Wyślij zapytanie', subject = 'Zapytanie ze strony' } = {}) {
  return `<form class="form" data-form data-subject="${subject}" novalidate>
 <div class="row2">
  <div class="fld"><label for="n-${id}">Imię</label><input id="n-${id}" name="Imię" autocomplete="given-name" required></div>
  <div class="fld"><label for="c-${id}">Telefon lub e-mail</label><input id="c-${id}" name="Kontakt" autocomplete="tel" required></div>
 </div>
 <div class="fld"><label for="s-${id}">Rodzaj usługi</label><select id="s-${id}" name="Usługa" required>${services.map((s) => `<option${s === selected ? ' selected' : ''}>${s}</option>`).join('')}</select></div>
 <div class="fld"><label for="d-${id}">${label}</label><textarea id="d-${id}" name="Opis" rows="4" required></textarea></div>
 <div class="hp" aria-hidden="true"><label>Nie wypełniaj <input name="website" tabindex="-1" autocomplete="off"></label></div>
 ${rodo(id)}
 <button class="btn" type="submit">${btn}</button>
 <p class="form-msg" role="status" aria-live="polite"></p>
</form>`;
}

const ctaBand = (h = 'Potrzebujesz wyceny?', t = 'Napisz lub zadzwoń – odpowiemy szybko i podamy uczciwe widełki cenowe.') => `
<section class="band"><div class="wrap band-in"><div><h2>${h}</h2><p>${t}</p></div>
<div class="btns"><a class="btn btn-light" href="/cennik#kalkulator">Wyceń sprzątanie</a><a class="btn btn-ghost-l" href="tel:${CFG.PHONE1_TEL}">Zadzwoń ${CFG.PHONE1}</a></div></div></section>`;

const hero = (h1, lead, crumb) => `<section class="page-hero"><div class="wrap">
${crumb ? `<p class="crumbs"><a href="/">Strona główna</a> › ${crumb}</p>` : ''}<h1>${h1}</h1><p class="lead">${lead}</p></div></section>`;

const li = (a) => `<ul class="ticks">${a.map((x) => `<li>${x}</li>`).join('')}</ul>`;

/* price helpers: range in net → shows both */
const g = (n) => Math.round(n * 1.23);
const rng = (a, b) => `<span class="pn">${a}–${b} zł netto</span><span class="pg">${g(a)}–${g(b)} zł brutto</span>`;
const priceRow = (l, a, b) => `<tr><th scope="row">${l}</th><td>${rng(a, b)}</td></tr>`;
const priceNote = (l, t) => `<tr><th scope="row">${l}</th><td>${t}</td></tr>`;

/* ============ PAGES ============ */
const pages = [];

// 1. HOME
pages.push({
  path: '/',
  title: 'Sprzątanie Augustów – Mieszkania, Domy, Biura i Pranie Tapicerki | W porządku',
  desc: 'Sprzątanie mieszkań, domów i biur oraz pranie tapicerki w Augustowie i okolicach (do 30 km). Własne środki, odkurzacz piorący i parownica. Jasne widełki cenowe.',
  body: `<section class="hero"><div class="wrap hero-in"><div>
 <p class="eyebrow">Augustów i okolice do 30 km</p>
 <h1>Profesjonalne sprzątanie w Augustowie i okolicach. Zajmiemy się tym.</h1>
 <p class="lead">Sprzątamy mieszkania, domy i biura. Przyjeżdżamy z własnymi środkami, odkurzaczem piorącym i parownicą. Jasne widełki cenowe bez zbędnych wizyt wstępnych.</p>
 <div class="btns"><a class="btn" href="/cennik#kalkulator">Sprawdź cennik i kalkulator</a><a class="btn btn-ghost" href="${CFG.WHATSAPP_URL}" target="_blank" rel="noopener">${I.wa} Napisz na WhatsApp</a></div>
 <ul class="hero-pts"><li>${I.check}Faktura VAT 23%</li><li>${I.check}Własne środki i sprzęt</li><li>${I.check}Bez ukrytych kosztów</li></ul></div>
 <div class="hero-art" aria-hidden="true"><img src="/assets/hero.svg" width="520" height="420" alt=""></div></div></section>

<section class="sec"><div class="wrap"><h2 class="c">Nasze usługi</h2><p class="sub c">Wybierz kierunek i sprawdź szczegóły oraz ceny.</p>
<div class="cards">
 <a class="card" href="/sprzatanie-mieszkan-i-domow"><span class="ic">${I.home}</span><h3>Sprzątanie mieszkań i domów</h3><p>Standardowe, generalne oraz regularna współpraca (2, 3 lub 4 razy w miesiącu ze zniżką).</p><span class="more">Zobacz zakres →</span></a>
 <a class="card" href="/pranie-tapicerki-i-parownica"><span class="ic">${I.sofa}</span><h3>Pranie tapicerki i parownica</h3><p>Ekstrakcyjne pranie kanap, materacy i dywanów oraz higieniczne czyszczenie parą.</p><span class="more">Zobacz cennik →</span></a>
 <a class="card" href="/sprzatanie-biur"><span class="ic">${I.office}</span><h3>Sprzątanie biur</h3><p>Stała obsługa firm w Augustowie. Czyste stanowiska pracy i faktura VAT 23%.</p><span class="more">Dla firm →</span></a>
 <a class="card" href="/opieka"><span class="ic">${I.heart}</span><h3>Pomoc i opieka na zapytanie</h3><p>Wsparcie dla seniorów, pomoc przy dzieciach lub opieka nad zwierzakiem podczas wyjazdu.</p><span class="more">Napisz do nas →</span></a>
</div></div></section>

<section class="sec alt"><div class="wrap incl"><div><h2>W cenie każdej usługi</h2><p class="sub">Bez niespodzianek – to, czego potrzeba do dobrze wykonanej pracy, mamy ze sobą.</p></div>
${li(['Nasze sprawdzone środki czystości, odkurzacz i mop', 'Możliwość użycia parownicy i odkurzacza piorącego', 'Przejrzyste widełki cenowe (netto i brutto)', 'Rzetelność, punktualność i brak ukrytych kosztów'])}</div></section>
${ctaBand('Zamów sprzątanie w Augustowie', 'Podaj metraż i kilka zdjęć – szybko odpowiemy z dokładną wyceną.')}`,
});

// 2. MIESZKANIA
pages.push({
  path: '/sprzatanie-mieszkan-i-domow', crumb: 'Sprzątanie mieszkań i domów',
  title: 'Sprzątanie mieszkań i domów Augustów | W porządku',
  desc: 'Sprzątanie standardowe i generalne mieszkań i domów w Augustowie. Mycie AGD, regularna współpraca z rabatem. Uczciwe widełki cenowe od–do.',
  body: `${hero('Sprzątanie mieszkań i domów – dokładnie i na jasnych zasadach', 'Wybierz zakres dopasowany do Twoich potrzeb. Nie tracimy Twojego czasu na wstępne wyceny w mieszkaniu – podajemy uczciwe widełki cenowe od–do, a dokładną kwotę ustalamy na podstawie kilku zdjęć lub krótkiej rozmowy.', 'Sprzątanie mieszkań i domów')}
<section class="sec"><div class="wrap two">
<article class="panel"><h2>Co wchodzi w sprzątanie standardowe?</h2>${li(['Odkurzanie i mycie wszystkich podłóg', 'Wycieranie kurzu z dostępnych powierzchni', 'Kuchnia: blaty, zlew, płyta grzewcza, fronty szafek z zewnątrz', 'Łazienka i toaleta: umywalka, WC, prysznic/wanna, lustra, armatura', 'Wyniesienie śmieci'])}</article>
<article class="panel"><h2>Sprzątanie generalne</h2><p>Wszystko ze standardu plus: mycie szafek wewnątrz, usuwanie kamienia, czyszczenie fug, drzwi, klamek, listew przypodłogowych, kaloryferów oraz mycie okien od wewnątrz.</p></article>
</div></section>
<section class="sec alt"><div class="wrap two">
<article class="panel"><h2>Usługi dodatkowe (sprzęt AGD)</h2><p>Możesz rozszerzyć każdą wizytę o dokładne mycie:</p>${li(['Piekarnika', 'Lodówki (wewnątrz)', 'Pralki', 'Zmywarki', 'Ekspresu do kawy', 'Mikrofalówki'])}</article>
<article class="panel hl"><h2>Współpraca regularna (opłaca się bardziej)</h2>${li([`2 razy w miesiącu: stały rabat ${CFG.DISC.two}`, `3 razy w miesiącu: stały rabat ${CFG.DISC.three}`, `4 razy w miesiącu (co tydzień): najwyższy rabat ${CFG.DISC.four} + usługa dodatkowa w gratisie do wyboru (np. prasowanie, rozwieszenie prania lub mycie pralki).`])}</article>
</div></section>
<section class="sec"><div class="wrap"><h2>Ile to kosztuje?</h2><p class="sub">Orientacyjne widełki znajdziesz w <a href="/cennik">cenniku</a>, a własną wycenę policzysz w <a href="/cennik#kalkulator">kalkulatorze online</a>.</p></div></section>
${ctaBand()}`,
});

// 3. TAPICERKA
pages.push({
  path: '/pranie-tapicerki-i-parownica', crumb: 'Pranie tapicerki i parownica',
  title: 'Pranie tapicerki, kanap, materacy i mycie parownicą Augustów | W porządku',
  desc: 'Pranie kanap, foteli, materacy i dywanów odkurzaczem piorącym oraz dezynfekcja parą w Augustowie. Cennik netto i brutto. Usuwamy plamy, roztocza i zapachy.',
  body: `${hero('Pranie tapicerki i czyszczenie parownicą', 'Odświeżamy meble tapicerowane profesjonalnym odkurzaczem piorącym oraz dezynfekujemy powierzchnie gorącą parą bez agresywnej chemii. Usuwamy plamy, roztocza, sierść i nieprzyjemne zapachy.', 'Pranie tapicerki i parownica')}
<section class="sec"><div class="wrap narrow"><h2>Cennik prania tapicerki</h2>
<div class="toggle" role="group" aria-label="Rodzaj cen"><button data-mode="gross" class="on">Ceny brutto (z 23% VAT)</button><button data-mode="net">Ceny netto (dla firm)</button></div>
<table class="ptable"><tbody>
${priceRow('Krzesło', 15, 25)}${priceRow('Fotel', 40, 70)}${priceRow('Kanapa 2-osobowa', 120, 170)}${priceRow('Kanapa 3-osobowa', 170, 250)}${priceRow('Materac', 100, 160)}${priceRow('Dywan (za m²)', 12, 20)}
</tbody></table><p class="note">Ceny orientacyjne. Dokładną kwotę ustalamy na podstawie zdjęć lub krótkiej rozmowy.</p></div></section>
<section class="sec alt"><div class="wrap two"><article class="panel"><h2>Pranie ekstrakcyjne</h2><p>Odkurzacz piorący wypłukuje brud z głębi włókien – kanapy, fotele, materace i dywany odzyskują świeżość i kolor.</p></article>
<article class="panel"><h2>Czyszczenie parą</h2><p>Gorąca para higienicznie odświeża powierzchnie i ogranicza roztocza – bez agresywnej chemii, bezpiecznie dla dzieci i zwierząt.</p></article></div></section>
${ctaBand('Zamów pranie tapicerki', 'Wyślij zdjęcie mebla – podamy cenę.')}`,
});

// 4. BIURA
pages.push({
  path: '/sprzatanie-biur', crumb: 'Sprzątanie biur',
  title: 'Sprzątanie biur Augustów – stała obsługa firm | W porządku',
  desc: 'Stałe sprzątanie biur i lokali usługowych w Augustowie. Biurka, podłogi, aneks, toalety. Faktura VAT 23%, bezpłatna wycena na miejscu.',
  body: `${hero('Sprzątanie biur w Augustowie – czystość, która wspiera Twój biznes', 'Oferujemy stałą współpracę dla biur i lokali usługowych. W cenie: biurka, blaty, podłogi, aneks kuchenny, toalety i wynoszenie śmieci. Okna, pranie foteli/wykładzin i klatki schodowe wyceniamy osobno.', 'Sprzątanie biur')}
<section class="sec"><div class="wrap narrow"><h2>Orientacyjne ceny</h2><p class="sub">1 wizyta przy sprzątaniu raz w tygodniu.</p>
<div class="toggle" role="group" aria-label="Rodzaj cen"><button data-mode="gross" class="on">Ceny brutto (z 23% VAT)</button><button data-mode="net">Ceny netto (dla firm)</button></div>
<table class="ptable"><tbody>${priceRow('do 50 m²', 150, 190)}${priceRow('do 100 m²', 300, 380)}${priceRow('do 150 m²', 450, 570)}${priceNote('powyżej 150 m²', 'wycena indywidualna')}</tbody></table>
<p class="note"><strong>Ważne:</strong> Ponieważ biura to zazwyczaj stała współpraca, przed startem przyjeżdżamy na krótką, bezpłatną wycenę na miejscu, aby dopasować harmonogram i stawkę.</p></div></section>
<section class="sec alt"><div class="wrap narrow"><h2>Umów bezpłatną wycenę na miejscu</h2>${form('office', { selected: 'Sprzątanie biura', label: 'Metraż biura i częstotliwość sprzątania', subject: 'Zapytanie – biuro' })}</div></section>`,
});

// 5. CENNIK
const NET = { m: [['Kawalerka / studio (do 35 m²)', 150, 230], ['2 pokoje (do 50 m²)', 180, 300], ['3 pokoje (do 70 m²)', 230, 380], ['4 pokoje (do 90 m²)', 290, 470]],
  d: [['do 100 m²', 350, 550], ['100–150 m²', 500, 800], ['150–200 m²', 700, 1100]] };
pages.push({
  path: '/cennik', crumb: 'Cennik i kalkulator', script: 'calc.js',
  title: 'Cennik sprzątania Augustów i kalkulator online | W porządku',
  desc: 'Cennik sprzątania mieszkań i domów w Augustowie (netto i brutto) oraz kalkulator online z widełkami cenowymi. Sprawdź, ile kosztuje sprzątanie.',
  body: `${hero('Cennik sprzątania – przejrzyste widełki cenowe', 'Wybierz sposób wyświetlania cen i sprawdź orientacyjne widełki. Dokładną wycenę policzysz w kalkulatorze poniżej.', 'Cennik i kalkulator')}
<section class="sec"><div class="wrap narrow">
<div class="toggle" role="group" aria-label="Rodzaj cen"><button data-mode="gross" class="on">Ceny brutto (z 23% VAT)</button><button data-mode="net">Ceny netto (dla firm)</button></div>
<h2>Mieszkania (standardowe)</h2><table class="ptable"><tbody>${NET.m.map((r) => priceRow(...r)).join('')}</tbody></table>
<h2>Domy <small>(cały dom wraz ze schodami)</small></h2><table class="ptable"><tbody>${NET.d.map((r) => priceRow(...r)).join('')}${priceNote('powyżej 200 m²', 'wycena indywidualna')}</tbody></table>
<p class="note">Cennik domów letniskowych i apartamentów turystycznych – wkrótce. Zapytaj o wycenę indywidualną.</p>
</div></section>
<section class="sec alt"><div class="wrap"><h2>Co wpływa na ostateczną cenę?</h2><div class="cards c2">
<div class="card flat"><h3>Zwierzęta w domu (+10%)</h3><p>Sierść wymaga dokładniejszego odkurzania i więcej czasu.</p></div>
<div class="card flat"><h3>Stopień zabrudzenia (+20–30%)</h3><p>Dotyczy mocnego zabrudzenia i dużej ilości rzeczy na powierzchniach.</p></div>
<div class="card flat"><h3>Dodatkowa łazienka lub toaleta (+40–60 zł)</h3><p>Dotyczy również mniejszych domów z dwoma łazienkami.</p></div>
<div class="card flat"><h3>Liczba osób w ekipie (+10%)</h3><p>+10% za ekipę 2-osobową na życzenie klienta, gdy zależy Ci na czasie; jeśli wysyłamy 2 osoby z własnej inicjatywy, cena się nie zmienia.</p></div>
</div></div></section>
<section class="sec" id="kalkulator"><div class="wrap narrow"><h2>Kalkulator wyceny</h2><p class="sub">Wynik to orientacyjne widełki cenowe – dokładną kwotę potwierdzimy po zdjęciach lub rozmowie.</p>
<div class="calc" id="calc" data-net='${JSON.stringify(NET)}'>
 <fieldset><legend>1. Obiekt i rozmiar</legend>
  <div class="row2"><div class="fld"><label for="k-type">Rodzaj obiektu</label><select id="k-type"><option value="m">Mieszkanie</option><option value="d">Dom</option><option value="b">Biuro (1 wizyta / tydzień)</option></select></div>
  <div class="fld"><label for="k-size">Wielkość</label><select id="k-size"></select></div></div></fieldset>
 <fieldset id="k-extra"><legend>2. Dopłaty</legend>
  <label class="opt"><input type="checkbox" data-pct="10,10"> Zwierzęta w domu (+10%)</label>
  <label class="opt"><input type="checkbox" data-fix="40,60"> Druga łazienka (+40–60 zł)</label>
  <label class="opt"><input type="checkbox" data-pct="20,30"> Mocniejsze zabrudzenie (+20–30%)</label>
  <label class="opt"><input type="checkbox" data-pct="10,10"> Ekipa 2-osobowa (+10%)</label></fieldset>
 <fieldset><legend>3. Pranie tapicerki</legend><div class="up">
  ${[['Krzesło', 15, 25], ['Fotel', 40, 70], ['Kanapa 2-osobowa', 120, 170], ['Kanapa 3-osobowa', 170, 250], ['Materac', 100, 160], ['Dywan (m²)', 12, 20]].map(([l, a, b]) => `<label class="qty"><span>${l} <small>${a}–${b} zł netto</small></span><input type="number" min="0" max="50" value="0" inputmode="numeric" data-up="${a},${b}" data-l="${l}"></label>`).join('')}</div></fieldset>
 <fieldset><legend>4. Sprzęt AGD <small>(do wyceny)</small></legend>
  ${['Piekarnik', 'Lodówka', 'Pralka', 'Zmywarka', 'Ekspres', 'Mikrofalówka'].map((x) => `<label class="opt inl"><input type="checkbox" data-agd="${x}"> ${x} <em>do wyceny</em></label>`).join('')}</fieldset>
 <div class="result" aria-live="polite"><div class="res-l">Szacowana cena</div>
  <div class="res-n"><span class="rl">netto</span> <strong id="r-net">—</strong></div>
  <div class="res-n"><span class="rl">brutto (23% VAT)</span> <strong id="r-gross">—</strong></div>
  <p id="r-agd" class="note"></p></div>
 <form class="form" data-form data-subject="Wycena z kalkulatora" novalidate>
  <input type="hidden" name="Wycena" id="k-summary">
  <div class="row2"><div class="fld"><label for="n-calc">Imię</label><input id="n-calc" name="Imię" required></div><div class="fld"><label for="c-calc">Telefon lub e-mail</label><input id="c-calc" name="Kontakt" required></div></div>
  <div class="hp" aria-hidden="true"><label>Nie wypełniaj <input name="website" tabindex="-1" autocomplete="off"></label></div>
  ${rodo('calc')}<button class="btn" type="submit">Wyślij tę wycenę do nas</button><p class="form-msg" role="status" aria-live="polite"></p></form>
</div></div></section>`,
});

// 6. OPIEKA
pages.push({
  path: '/opieka', crumb: 'Opieka i pomoc na zapytanie',
  title: 'Opieka i pomoc domowa na zapytanie Augustów | W porządku',
  desc: 'Pomoc i opieka na zapytanie w Augustowie: wsparcie dla seniorów, dorywcza opieka nad dziećmi, opieka nad psem lub kotem podczas wyjazdu.',
  body: `${hero('Pomoc i opieka – napisz, czego potrzebujesz', 'Naszym głównym kierunkiem jest sprzątanie, ale rozumiemy, że czasem potrzebujesz zaufanej osoby do innych spraw. Skontaktuj się z nami i opisz swoją potrzebę – sprawdzimy, jak możemy pomóc:', 'Opieka i pomoc na zapytanie')}
<section class="sec"><div class="wrap two"><div>${li(['Wsparcie dla osób starszych (zakupy, towarzystwo, drobna pomoc w domu)', 'Dorywcza opieka nad dziećmi', 'Opieka nad psem lub kotem podczas Twojego wyjazdu'])}</div>
<div class="panel"><h2>Opisz swoją potrzebę</h2>${form('care', { services: ['Wsparcie dla osoby starszej', 'Opieka nad dziećmi', 'Opieka nad zwierzakiem', 'Inne'], label: 'Opisz, czego potrzebujesz (termin, miejsce)', subject: 'Zapytanie – opieka / pomoc' })}</div></div></section>`,
});

// 7. KONTAKT
pages.push({
  path: '/kontakt', crumb: 'Kontakt',
  title: 'Kontakt – zamów sprzątanie w Augustowie | W porządku',
  desc: 'Skontaktuj się z W porządku: telefon 793 550 334, WhatsApp, Messenger lub formularz. Sprzątanie w Augustowie i okolicach do 30 km.',
  body: `${hero('Skontaktuj się z nami', 'Napisz na WhatsApp, Messenger lub wypełnij formularz. Podaj metraż, liczbę pokoi oraz (opcjonalnie) kilka zdjęć, a szybko podamy dokładną wycenę.', 'Kontakt')}
<section class="sec"><div class="wrap two">
<div><h2>Dane kontaktowe</h2><ul class="clist">
<li>${I.phone}<span>${tel('+48 ' + CFG.PHONE1, CFG.PHONE1_TEL)}<br>${tel('+48 ' + CFG.PHONE2, CFG.PHONE2_TEL)}</span></li>
<li>${I.mail}<a href="mailto:${CFG.EMAIL}">${CFG.EMAIL}</a></li>
<li>${I.home}<span>Augustów i okolice (do 30 km)</span></li></ul>
<div class="btns"><a class="btn" href="${CFG.WHATSAPP_URL}" target="_blank" rel="noopener">${I.wa} WhatsApp</a><a class="btn btn-ghost" href="${CFG.MESSENGER_URL}" target="_blank" rel="noopener">${I.ms} Messenger</a></div></div>
<div class="panel"><h2>Formularz zapytania</h2>${form('contact', { subject: 'Zapytanie – kontakt' })}</div></div></section>`,
});

// 8. POLITYKA
const H = 'font-weight:600';
pages.push({
  path: '/polityka-prywatnosci', crumb: 'Polityka prywatności',
  title: 'Polityka prywatności | W porządku',
  desc: 'Polityka prywatności i informacje o przetwarzaniu danych osobowych (RODO) oraz plikach cookies w serwisie W porządku.',
  body: `${hero('Polityka prywatności', 'Informacja o przetwarzaniu danych osobowych zgodnie z art. 13 RODO.', 'Polityka prywatności')}
<section class="sec"><div class="wrap narrow prose">
<h2>1. Administrator danych</h2><p>Administratorem Twoich danych osobowych jest <strong>[Nazwa firmy]</strong>, NIP: <strong>[NIP]</strong>, adres: <strong>[Adres]</strong> (marka „W porządku”). Kontakt: <a href="mailto:${CFG.EMAIL}">${CFG.EMAIL}</a>, tel. +48 ${CFG.PHONE1}.</p>
<h2>2. Cel i podstawa prawna przetwarzania</h2><ul><li>odpowiedź na zapytanie z formularza lub wiadomość e-mail/komunikator – art. 6 ust. 1 lit. a i b RODO (zgoda; działania przed zawarciem umowy),</li><li>realizacja umowy i rozliczenia, w tym wystawienie faktury – art. 6 ust. 1 lit. b i c RODO,</li><li>dochodzenie lub obrona roszczeń oraz marketing własny usług – art. 6 ust. 1 lit. f RODO (prawnie uzasadniony interes).</li></ul>
<h2>3. Zakres danych</h2><p>W formularzu kontaktowym przetwarzamy: imię, telefon lub adres e-mail, rodzaj usługi oraz treść wiadomości (metraż, opis, ewentualnie zdjęcia). Podanie danych jest dobrowolne, ale niezbędne do odpowiedzi na zapytanie.</p>
<h2>4. Odbiorcy danych</h2><p>Dane mogą być powierzane dostawcom usług IT (hosting, poczta e-mail, obsługa formularzy), biuru rachunkowemu oraz organom uprawnionym na podstawie przepisów prawa. Dane nie są przekazywane poza Europejski Obszar Gospodarczy, chyba że dostawca zapewnia odpowiednie zabezpieczenia (np. standardowe klauzule umowne).</p>
<h2>5. Okres przechowywania</h2><p>Dane z zapytań przechowujemy do czasu udzielenia odpowiedzi, a następnie do 12 miesięcy, chyba że dojdzie do zawarcia umowy – wtedy przez okres wymagany przepisami (np. podatkowymi) lub przedawnienia roszczeń. Zgodę możesz wycofać w każdej chwili.</p>
<h2>6. Twoje prawa</h2><p>Masz prawo dostępu do danych, ich sprostowania, usunięcia, ograniczenia przetwarzania, przenoszenia, sprzeciwu oraz wycofania zgody (bez wpływu na zgodność z prawem wcześniejszego przetwarzania). Masz też prawo wniesienia skargi do Prezesa Urzędu Ochrony Danych Osobowych (ul. Stawki 2, 00-193 Warszawa).</p>
<h2>7. Pliki cookies</h2><p>Serwis wykorzystuje wyłącznie niezbędne pliki cookies lub pamięć przeglądarki potrzebne do jego prawidłowego działania. Nie stosujemy cookies reklamowych. W przypadku wdrożenia narzędzi analitycznych lub marketingowych polityka zostanie zaktualizowana, a zgoda zebrana przed ich uruchomieniem. Cookies możesz wyłączyć w ustawieniach przeglądarki.</p>
<h2>8. Zautomatyzowane podejmowanie decyzji</h2><p>Nie podejmujemy decyzji w sposób zautomatyzowany ani nie profilujemy użytkowników.</p>
<p class="note">Ostatnia aktualizacja: ${new Date().toISOString().slice(0, 10)}.</p></div></section>`,
});

/* ============ BUILD ============ */
const OUT = 'dist';
fs.rmSync(OUT, { recursive: true, force: true });
fs.cpSync('src/assets', path.join(OUT, 'assets'), { recursive: true });
{const f=path.join(OUT,'assets/app.js');fs.writeFileSync(f,fs.readFileSync(f,'utf8').replace("endpoint:''",'endpoint:'+JSON.stringify(CFG.FORM_ENDPOINT)));}
for (const p of pages) {
  const dir = p.path === '/' ? OUT : path.join(OUT, p.path);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), layout(p, p.body));
}
const today = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(OUT, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages
    .map((p) => `<url><loc>${CFG.SITE_URL}${p.path === '/' ? '/' : p.path + '/'}</loc><lastmod>${today}</lastmod><priority>${p.path === '/' ? '1.0' : '0.8'}</priority></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${CFG.SITE_URL}/sitemap.xml\n`);
fs.writeFileSync(path.join(OUT, '.htaccess'),
`# Hostinger / Apache
RewriteEngine On
RewriteCond %{HTTPS} off
RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]
DirectoryIndex index.html
<IfModule mod_expires.c>
ExpiresActive On
ExpiresByType image/svg+xml "access plus 1 year"
ExpiresByType text/css "access plus 1 month"
ExpiresByType application/javascript "access plus 1 month"
</IfModule>
<IfModule mod_deflate.c>
AddOutputFilterByType DEFLATE text/html text/css application/javascript image/svg+xml application/json
</IfModule>
`);
console.log('Built', pages.length, 'pages → dist/');

/* ============ LOCAL (offline) VARIANT: dist-local/ — open index.html by double click ============ */
{
  const L = 'dist-local';
  fs.rmSync(L, { recursive: true, force: true });
  fs.cpSync(OUT, L, { recursive: true });
  for (const p of pages) {
    const depth = p.path === '/' ? 0 : p.path.split('/').filter(Boolean).length;
    const pre = depth ? '../'.repeat(depth) : './';
    const f = path.join(L, p.path === '/' ? '' : p.path, 'index.html');
    let h = fs.readFileSync(f, 'utf8');
    h = h.replace(/(href|src)="\/([^"#]*)(#[^"]*)?"/g, (m, a, u, hash = '') => {
      if (a === 'href' && /\.(svg|ico)$/.test(u)) return `${a}="${pre}${u}"`;
      if (/\.\w+$/.test(u)) return `${a}="${pre}${u}${hash}"`;
      return `${a}="${pre}${u ? u.replace(/\/?$/, '/') : ''}index.html${hash}"`;
    });
    fs.writeFileSync(f, h);
  }
  fs.rmSync(path.join(L, '.htaccess'), { force: true });
  console.log('Built local variant → dist-local/ (open dist-local/index.html)');
}
