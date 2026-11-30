/* Go-Wheels static site generator. No dependencies: node build.js → dist/ */
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const DIST = path.join(ROOT, 'dist');
const read = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', p), 'utf8'));
const S = read('site.json');
let fleet = read('fleet.json');
const posts = read('posts.json');
const YEAR = new Date().getFullYear();

/* ---------------- data prep ---------------- */
const warnings = [];
fleet = fleet.map((c) => {
	const out = { ...c };
	if (out.collection === 'mid-suv-extra') out.collection = 'safari-tour'; // "Joy car" is listed under SUVs
	if (out.gear && !/auto|manual/i.test(out.gear)) { warnings.push(`gearbox "${out.gear}" for ${out.name} is not a gearbox; hidden`); out.gear = ''; }
	return out;
});
const bySlug = Object.fromEntries(fleet.map((c) => [c.slug, c]));

/* ---------------- helpers ---------------- */
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const money = (n) => 'KSh ' + Number(n).toLocaleString('en-KE');
const seats = (s) => { const t = String(s || '').replace(/^0+/, '').replace(/\s+/g, ''); return t ? `${t} seats` : ''; };
const paras = (t) => String(t).split(/\n\s*\n/).map((p) => `<p>${esc(p)}</p>`).join('');
const fmtDate = (d) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const wa = (text) => `https://wa.me/${S.whatsapp}?text=${encodeURIComponent(text)}`;
const tel = (n) => `tel:${n}`;
const ico = {
	arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14m-5-5 5 5-5 5"/></svg>',
	phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M5 3.5h3.2l1.6 4.3-2.1 1.4a11 11 0 0 0 7.1 7.1l1.4-2.1 4.3 1.6V19a1.5 1.5 0 0 1-1.6 1.5A16.5 16.5 0 0 1 3.5 5.1 1.5 1.5 0 0 1 5 3.5Z"/></svg>',
	wa: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.2a9.7 9.7 0 0 0-8.3 14.8L2.3 21.8l4.9-1.3A9.7 9.7 0 1 0 12 2.2Zm0 17.7a8 8 0 0 1-4.1-1.1l-.3-.2-2.9.8.8-2.8-.2-.3A8 8 0 1 1 12 19.9Zm4.4-6c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8 1c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.1 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5a.9.9 0 0 0-.7.3 2.8 2.8 0 0 0-.9 2.1 5 5 0 0 0 1 2.6 11.2 11.2 0 0 0 4.3 3.8c1.6.7 2.2.7 3 .6.5-.1 1.4-.6 1.6-1.1.2-.6.2-1 .1-1.1l-.5-.2Z"/></svg>',
	search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
	grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/></svg>',
	list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>'
};

const collections = S.collections.map((c) => {
	const cars = fleet.filter((f) => f.collection === c.slug);
	const rep = bySlug[c.image] || cars[0];
	return { ...c, cars, count: cars.length, from: Math.min(...cars.map((x) => x.day)), img: rep ? rep.image : '' };
});
const colTitle = (slug) => (collections.find((c) => c.slug === slug) || {}).title || '';

/* ---------------- layout ---------------- */
const NAV = [
	['/fleet/', 'Fleet'], ['/travel/', 'Kenya travel packages'], ['/earn/', 'Earn with my car'], ['/rent-to-own/', 'Rent to own'],
	['/import/', 'Car import'], ['/about/', 'About us'], ['/journal/', 'Journal'], ['/faq/', 'FAQs'], ['/contact/', 'Contact us']
];
const TOP = [['/fleet/', 'Fleet'], ['/travel/', 'Travel packages'], ['/earn/', 'Earn with my car'], ['/rent-to-own/', 'Rent to own']];
const townOptions = [...S.towns, 'Other'].map((t) => `<option>${esc(t)}</option>`).join('');

function field({ label, name, type = 'text', req = false, options, trip, ph = '', rows, full, value = '', readonly }) {
	const id = 'f-' + Math.random().toString(36).slice(2, 8);
	const common = `id="${id}" data-label="${esc(label)}"${req ? ' required' : ''}${trip ? ` data-trip="${trip}"` : ''}${readonly ? ' readonly' : ''}`;
	let el;
	if (options) el = `<select ${common}><option value="">Select</option>${options.map((o) => `<option>${esc(o)}</option>`).join('')}</select>`;
	else if (rows) el = `<textarea ${common} rows="${rows}" placeholder="${esc(ph)}"></textarea>`;
	else el = `<input ${common} type="${type}" name="${esc(name || label)}" placeholder="${esc(ph)}" value="${esc(value)}"${type === 'tel' ? ' inputmode="tel" autocomplete="tel"' : ''}${type === 'email' ? ' autocomplete="email"' : ''}${label === 'Name' || label === 'Full name' ? ' autocomplete="name"' : ''}>`;
	return `<div class="field${full ? ' full' : ''}"><label for="${id}">${esc(label)}${req ? ' *' : ''}</label>${el}</div>`;
}
const actions = (waLabel = 'Send on WhatsApp') => `<div class="form-actions full"><button class="btn btn--wa" type="submit" data-send="wa">${ico.wa} ${waLabel}</button><button class="btn" type="submit" data-send="mail">Send by email</button></div><p class="form-note full">This opens WhatsApp (or your email app) with your details filled in. Nothing is stored on this site.</p><div class="form-ok full" role="status">Thanks. Your message is ready to send in the app that just opened. If nothing opened, call ${esc(S.phonesDisplay[0])}.</div>`;

const reserveFields = (carField) => `${carField || ''}${field({ label: 'Name', req: true, full: true })}${field({ label: 'Phone', type: 'tel', req: true })}${field({ label: 'Town', options: [...S.towns, 'Other'], trip: 'town' })}${field({ label: 'Pick-up date', type: 'date', trip: 'from' })}${field({ label: 'Return date', type: 'date', trip: 'to' })}${field({ label: 'Note (optional)', rows: 3, full: true })}`;

function layout({ title, desc, body, route, ogImage, dark }) {
	const full = title === S.brand ? `${S.brand} Car Hire & Sales: Car hire, Earn with my car, Rent to own | Kenya` : `${title} | ${S.brand}`;
	const jsonld = route === '/' ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'AutoRental', name: S.company, telephone: S.phones[0], email: S.email, address: S.address, areaServed: S.towns, image: S.logo })}</script>` : '';
	return `<!doctype html>
<html lang="en" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(full)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#0E0E0C">
<meta property="og:title" content="${esc(full)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="website">${ogImage ? `<meta property="og:image" content="${esc(ogImage)}">` : ''}
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preconnect" href="https://gowheels.co.ke" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&family=Instrument+Sans:wght@400..700&display=swap">
<link rel="icon" href="${esc(S.logo)}">
<link rel="stylesheet" href="/assets/css/site.css">
${jsonld}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<div class="progress" aria-hidden="true"></div>
<header class="top"><div class="wrap top__in">
<a class="brand" href="/" aria-label="${esc(S.brand)} home"><img src="${esc(S.logo)}" alt="${esc(S.brand)}: ${esc(S.tagline)}" width="160" height="44"></a>
<nav class="top__links" aria-label="Main">${TOP.map(([h, l]) => `<a href="${h}"${route === h ? ' aria-current="page"' : ''}>${l}</a>`).join('')}</nav>
<div class="top__cta"><a class="btn btn--ink btn--sm" href="/fleet/">Reserve a car</a><button class="menu-btn" data-menu aria-expanded="false" aria-controls="overlay"><i></i>Menu</button></div>
</div></header>

<div class="overlay" id="overlay" aria-hidden="true" role="dialog" aria-label="Menu">
<div class="overlay__bar"><a href="/"><img src="${esc(S.logo)}" alt="${esc(S.brand)}"></a><button class="menu-btn" data-menu-close>Close</button></div>
<nav class="overlay__nav" aria-label="Full menu"><a href="/">Home</a>${NAV.map(([h, l]) => `<a href="${h}">${l}</a>`).join('')}</nav>
<div class="overlay__foot"><a href="${tel(S.phones[0])}">${esc(S.phonesDisplay[0])}</a><a href="${tel(S.phones[1])}">${esc(S.phonesDisplay[1])}</a><a href="mailto:${S.email}">${S.email}</a><a href="${wa('Hello Go-Wheels, I’m interested in your car hire services.')}" target="_blank" rel="noopener">WhatsApp us</a></div>
</div>

<main id="main">
${body}
</main>

<footer class="foot"><div class="wrap">
<p class="foot__big" aria-hidden="true">Go-Wheels</p>
<div class="foot__grid">
<div><a class="foot__logo" href="/"><img src="${esc(S.logo)}" alt="${esc(S.brand)}"></a>
<p class="muted" style="max-width:40ch">Why choose Go-Wheels Car Hire? We offer a wide range of vehicles with flexible rental options, including self-drive and chauffeur-driven services. We serve locals, tourists, corporates, and expats, with no hidden costs.</p>
<a class="btn btn--gold" href="/travel/">Get started</a></div>
<div><h4>Explore</h4><ul><li><a href="/">Home</a></li><li><a href="/about/">About us</a></li><li><a href="/fleet/">Hire a car</a></li><li><a href="/travel/">Kenya travel &amp; car hire packages</a></li><li><a href="/earn/">Earn with my car</a></li><li><a href="/rent-to-own/">Rent to own</a></li><li><a href="/import/">Car import</a></li><li><a href="/journal/">Journal</a></li><li><a href="/faq/">FAQs</a></li><li><a href="/contact/">Contact us</a></li></ul></div>
<div><h4>Fleet</h4><ul>${collections.map((c) => `<li><a href="/fleet/?c=${c.slug}">${esc(c.title)}</a></li>`).join('')}</ul></div>
<div><h4>Contact</h4><ul><li><a href="${tel(S.phones[0])}">${esc(S.phonesDisplay[0])}</a></li><li><a href="${tel(S.phones[1])}">${esc(S.phonesDisplay[1])}</a></li><li><a href="mailto:${S.email}">${S.email}</a></li><li>${esc(S.address)}</li><li><a href="${esc(S.termsUrl)}">Terms &amp; policies</a></li></ul>
<div class="socials" style="margin-top:18px">${S.socials.map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${s.name}</a>`).join('')}</div></div>
</div>
<div class="foot__bottom"><span>© ${YEAR} ${esc(S.company)}. All rights reserved.</span><span>${S.towns.join(' · ')}</span></div>
</div></footer>

<nav class="mbar" aria-label="Quick contact"><a href="${tel(S.phones[0])}">${ico.phone}<span>Call</span></a><a href="${wa('Hello Go-Wheels, I’m interested in your car hire services.')}" target="_blank" rel="noopener">${ico.wa}<span>WhatsApp</span></a><a href="/fleet/"><span>Reserve</span>${ico.arrow}</a></nav>

<div class="scrim" id="scrim" data-drawer-close></div>
<aside class="drawer" id="drawer" aria-hidden="true" role="dialog" aria-labelledby="drawer-title">
<div class="drawer__head"><div><h2 id="drawer-title">Reserve this car</h2><p id="drawer-sub"></p></div><button class="x" data-drawer-close aria-label="Close">×</button></div>
<div class="drawer__body"><form class="form-grid form-grid--2" data-enquiry data-intro="Hello Go-Wheels, I’d like to book a car." data-subject="Booking enquiry">
${reserveFields(field({ label: 'Car', readonly: true, full: true }))}
${actions('Reserve on WhatsApp')}
</form></div></aside>

<script>window.GW=${JSON.stringify({ whatsapp: S.whatsapp, email: S.email })};</script>
<script src="/assets/js/site.js" defer></script>
</body></html>`;
}

/* ---------------- components ---------------- */
function priceHtml(c) {
	const unit = c.unit === 'hour' ? 'hour' : 'day';
	const main = c.dayMax ? `${money(c.day)} – ${Number(c.dayMax).toLocaleString('en-KE')}` : money(c.day);
	return `<div class="car__price"><b>${main}</b><span>/ ${unit}</span>${c.month ? `<span class="m">${money(c.month)} / month</span>` : ''}</div>`;
}
function carCard(c, i = 0) {
	const chips = [seats(c.seats), c.cc, c.fuel, c.gear].filter(Boolean).map((t) => `<span class="chip">${esc(t)}</span>`).join('');
	return `<article class="car" data-c="${c.collection}" data-name="${esc(c.name)}" data-brand="${esc(c.brand)}" data-code="${esc(c.code)}" data-fuel="${esc(c.fuel)}" data-gear="${esc(c.gear)}" data-day="${c.day}">
${c.code ? `<span class="car__code">${esc(c.code)}</span>` : ''}
<a class="car__img" href="/fleet/${c.slug}/" tabindex="-1" aria-hidden="true"><img src="${esc(c.image)}"${c.srcset ? ` srcset="${esc(c.srcset)}" sizes="(min-width:1100px) 22vw, (min-width:700px) 45vw, 92vw"` : ''} alt="${esc(c.name)}" loading="${i < 3 ? 'eager' : 'lazy'}" decoding="async"></a>
<div class="car__body"><h3><a href="/fleet/${c.slug}/">${esc(c.name)}</a></h3><div class="chips">${chips}</div>${priceHtml(c)}
<div class="car__actions"><button class="btn btn--ink btn--sm" data-reserve="${esc(c.name)}" data-title="Reserve ${esc(c.name)}" data-sub="${esc(colTitle(c.collection))}">Reserve</button><a class="btn btn--sm" href="/fleet/${c.slug}/">Details</a></div></div>
</article>`;
}
const pageHead = (crumb, title, lead) => `<section class="page-head wrap"><p class="crumbs"><a href="/">Home</a> / ${esc(crumb)}</p><h1 class="h-xl">${title}</h1>${lead ? `<p class="lead muted" style="margin-top:22px">${esc(lead)}</p>` : ''}</section>`;
const faqHtml = () => S.faqs.map((f, i) => `<details class="q"${i === 0 ? ' open' : ''}><summary>${i + 1}. ${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('');
const postCard = (p) => `<article class="post rv" data-t="${esc((p.title + ' ' + p.excerpt).toLowerCase())}"><a class="post__img" href="${esc(p.link)}" tabindex="-1" aria-hidden="true">${p.image ? `<img src="${esc(p.image)}" alt="" loading="lazy" decoding="async">` : ''}</a><time datetime="${p.date}">${fmtDate(p.date)}</time><h3><a href="${esc(p.link)}">${esc(p.title)}</a></h3><p>${esc(p.excerpt)}</p></article>`;

/* ---------------- pages ---------------- */
const pages = {};

pages['/'] = () => {
	const featured = ['toyota-vitz', 'toyota-axio', 'nissan-xtrail', 'toyota-land-cruiser-prado', 'toyota-noah', 'range-rover'].map((s) => bySlug[s]).filter(Boolean);
	const H = S.hero;
	return layout({
		title: S.brand, route: '/', ogImage: H.image,
		desc: 'Go-Wheels is your trusted mobility partner in Kenya: car hire, earn with your car, rent-to-own, 4×4 game drives and car import across Nairobi, Mombasa, Nanyuki and Naivasha.',
		body: `
<section class="hero2"><img class="hero2__bg" src="${esc(H.image)}" alt="" fetchpriority="high" decoding="async">
<div class="wrap hero2__in">
<p class="eyebrow hero2__eyebrow">Car hire · Earn · Rent to own</p>
<h1 class="hero2__h1">${H.headline.map((l, i) => `<a href="${H.links[i]}" style="--i:${i}"><small>0${i + 1}</small><span>${esc(l)}</span></a>`).join('')}</h1>
<div class="hero2__row"><p class="lead hero2__text">${esc(H.text)}</p>
<div class="hero__cta"><a class="btn btn--gold" href="/fleet/">Book a car ${ico.arrow}</a><a class="btn btn--ghost-light" href="/contact/">Get in touch</a><a class="btn btn--wa" href="${wa('Hello Go-Wheels, I’m interested in your car hire services.')}" target="_blank" rel="noopener">${ico.wa} WhatsApp</a></div></div>
<form class="finder finder--bar" id="finder" action="/fleet/" method="get"><div class="field"><label for="fc">Type of car</label><select id="fc" name="c"><option value="">Any type of car</option>${collections.map((c) => `<option value="${c.slug}">${esc(c.title)}</option>`).join('')}</select></div>
<div class="field"><label for="ff">Pick-up</label><input id="ff" type="date" name="from"></div><div class="field"><label for="ft">Return</label><input id="ft" type="date" name="to"></div>
<div class="field"><label for="fw">Town</label><select id="fw" name="town"><option value="">Any town</option>${S.towns.map((t) => `<option>${t}</option>`).join('')}</select></div>
<button class="btn btn--ink" type="submit">See available cars ${ico.arrow}</button></form>
</div></section>

<div class="marquee" aria-hidden="true"><div class="marquee__track">${[0, 1].map(() => `<span>${S.towns.join('</span><span>')}</span><span>Airport transfers</span><span>Short-term rentals</span><span>Long-term rentals</span><span>4×4 safari</span>`).join('')}</div></div>

<section class="section"><div class="wrap about">
<div class="rv"><p class="eyebrow">About us</p><h2 class="h-lg">${esc(S.about.title)}</h2><div class="lead" style="margin-top:24px">${S.about.paragraphs.map((p) => `<p>${esc(p)}</p>`).join('')}</div>
<div class="stats">${S.about.stats.map((s) => `<div class="stat"><b data-count="${s.n}">${s.n}</b><span>${s.l}</span></div>`).join('')}</div>
<p style="margin-top:32px"><a class="btn btn--ink" href="/about/">Learn more ${ico.arrow}</a></p></div>
<div class="about__imgs rv"><img src="${esc(S.about.images[0])}" alt="Go-Wheels rental car on the road" loading="lazy"><img src="${esc(S.about.images[1])}" alt="Go-Wheels rental car by the water" loading="lazy"></div>
</div></section>

<section class="section dark"><div class="wrap">
<div class="section-head"><div><p class="eyebrow">Choose your car</p><h2 class="h-lg">Seven ways<br>to hit the road.</h2></div><a class="btn btn--gold" href="/fleet/">View all cars ${ico.arrow}</a></div>
<div class="rail">${collections.map((c) => `<a class="cat" href="/fleet/?c=${c.slug}"><div class="cat__img"><img src="${esc(c.img)}" alt="${esc(c.title)}" loading="lazy"></div><div class="cat__body" style="color:var(--ink)"><h3>${esc(c.title)}</h3><p>${c.count} ${c.count === 1 ? 'vehicle' : 'vehicles'} · from ${money(c.from)} / day</p><span class="cat__go">Browse ${ico.arrow}</span></div></a>`).join('')}</div>
</div></section>

<section class="section"><div class="wrap">
<div class="section-head rv"><div><p class="eyebrow">Services</p><h2 class="h-lg">Amazing car hire services</h2></div><p class="lead muted" style="max-width:44ch">Affordable, reliable car hire across Kenya—from economy to luxury SUVs, Go-Wheels lets you drive your way.</p></div>
<div class="bento">
${S.services.map((s, i) => `<a class="tile s${i + 1} rv" href="${s.href}"><img src="${esc(s.image)}" alt="" loading="lazy"><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p><span class="go">${esc(s.cta)} ${ico.arrow}</span></a>`).join('')}
<a class="tile t t--ink rv" href="/earn/"><h3 class="h-md">Earn with my car</h3><p>Lease your car to us and earn guaranteed monthly income.</p><span class="go">Learn how ${ico.arrow}</span></a>
<a class="tile t t--gold rv" href="/rent-to-own/"><h3 class="h-md">Rent to own</h3><p>Drive today, own it tomorrow.</p><span class="go">See the program ${ico.arrow}</span></a>
<a class="tile t t--stone rv" href="/import/"><h3 class="h-md">Car import</h3><p>Japan, UK, South Africa. We source, inspect, ship and clear.</p><span class="go">Start an import ${ico.arrow}</span></a>
</div></div></section>

<section class="section section--tight" style="padding-top:0"><div class="wrap">
<div class="section-head"><div><p class="eyebrow">Featured fleet</p><h2 class="h-lg">Ready when you are.</h2></div><a class="link" href="/fleet/">See all ${fleet.length} cars ${ico.arrow}</a></div>
<div class="grid">${featured.map((c, i) => carCard(c, i)).join('')}</div>
</div></section>

<section class="section dark"><div class="wrap">
<div class="section-head"><div><p class="eyebrow">How it works</p><h2 class="h-lg">Car rental process</h2></div><p class="lead muted" style="max-width:56ch">${esc(S.stepsIntro)}</p></div>
<div class="steps" style="border-color:rgba(255,255,255,.25)">${S.steps.map((s, i) => `<div class="step rv" style="border-color:rgba(255,255,255,.14)"><div class="step__n" style="color:var(--gold-bright)">0${i + 1}</div><h3>${esc(s.title)}</h3><div>${s.text.split('\n\n').map((p) => `<p style="color:rgba(242,239,231,.7)">${esc(p)}</p>`).join('')}</div><img src="${esc(s.image)}" alt="" loading="lazy"></div>`).join('')}</div>
</div></section>

<section class="section"><div class="banner rv"><img src="${esc(S.banner.image)}" alt="" loading="lazy"><p class="eyebrow" style="color:var(--gold-bright)">Go-Wheels</p><h2 class="h-lg" style="max-width:14ch">${esc(S.banner.title)}</h2><p>${esc(S.banner.text)}</p><a class="btn btn--gold" href="/fleet/">Book a car ${ico.arrow}</a></div></section>

<section class="section" style="padding-top:0"><div class="wrap">
<div class="section-head"><div><p class="eyebrow">Reviews</p><h2 class="h-lg">Our customers’ reviews</h2></div></div>
<div class="quotes">${S.reviews.map((r) => `<figure class="quote rv" style="margin:0"><blockquote>${esc(r.text)}</blockquote><footer>${r.image ? `<img src="${esc(r.image)}" alt="" loading="lazy">` : `<span class="dot" aria-hidden="true">★</span>`}<span>${esc(r.who)}</span></footer></figure>`).join('')}</div>
</div></section>

<section class="section" style="padding-top:0"><div class="wrap duo">
<div class="duo__card duo__card--gold rv"><p class="eyebrow" style="color:var(--ink)">Earn with my car</p><h3>Your car works for you.</h3><p>${esc(S.earn.sub)}</p><a class="btn btn--ink" href="/earn/" style="align-self:start">Lease my car today ${ico.arrow}</a></div>
<div class="duo__card duo__card--ink rv"><p class="eyebrow">Rent to own</p><h3>${esc(S.rto.sub)}</h3><p>${esc(S.rto.intro[1])}</p><a class="btn btn--gold" href="/rent-to-own/" style="align-self:start">Get a free quote ${ico.arrow}</a></div>
</div></section>

<section class="section dark"><div class="wrap faq"><div><p class="eyebrow">FAQs</p><h2 class="h-lg">Frequently asked questions.</h2><p class="muted" style="margin-top:20px">${esc(S.faqIntro)}</p><a class="link" href="/faq/" style="margin-top:12px">All FAQs ${ico.arrow}</a></div>
<div class="faq-list" style="--line:rgba(255,255,255,.2)">${faqHtml().replace(/class="q"/g, 'class="q" style="border-color:rgba(255,255,255,.2)"')}</div></div></section>

<section class="section"><div class="wrap">
<div class="section-head"><div><p class="eyebrow">Journal</p><h2 class="h-lg">Latest news &amp; insights</h2></div><a class="link" href="/journal/">All articles ${ico.arrow}</a></div>
<div class="posts">${posts.slice(0, 3).map(postCard).join('')}</div></div></section>

<section class="section dark"><div class="wrap" style="text-align:center"><p class="eyebrow">Ready to roll?</p><h2 class="h-xl" style="margin-bottom:28px">Book a car</h2><p class="lead muted" style="margin-inline:auto">Reserve through our website, email, WhatsApp, or by calling our friendly support team.</p>
<div class="hero__cta" style="justify-content:center;margin-top:28px"><a class="btn btn--gold" href="/fleet/">Browse the fleet ${ico.arrow}</a><a class="btn btn--ghost-light" href="${tel(S.phones[0])}">${ico.phone} ${esc(S.phonesDisplay[0])}</a><a class="btn btn--wa" href="${wa('Hello Go-Wheels, I’m interested in your car hire services.')}" target="_blank" rel="noopener">${ico.wa} WhatsApp</a></div></div></section>`
	});
};

pages['/fleet/'] = () => {
	const fuelOptions = [...new Set(fleet.flatMap((c) => (c.fuel || '').toLowerCase().split('/').map((x) => x.trim()).filter(Boolean)))].sort();
	const maxP = Math.max(...fleet.map((c) => c.dayMax || c.day));
	const step = 500, top = Math.ceil(maxP / step) * step;
	return layout({
		title: 'Hire a car', route: '/fleet/',
		desc: `Browse ${fleet.length} cars for hire in Kenya: economy cars, sedans, SUVs, vans, pickups, buses and luxury cars, with daily and monthly rates.`,
		body: `${pageHead('Hire a car', 'Cars collection', 'Hire a car that suits your lifestyle — from compact city rides to luxury SUVs and wedding fleets. All our vehicles are clean, insured, and available across Nairobi, Mombasa, Nanyuki, and Naivasha.')}
<div class="toolbar"><div class="wrap">
<div class="toolbar__row">
<div class="search"><label class="sr" for="q">Search cars</label>${ico.search}<input id="q" type="search" placeholder="Search by name, brand or code" autocomplete="off"></div>
<div class="selects"><select id="fuel" aria-label="Fuel"><option value="">Any fuel</option>${fuelOptions.map((f) => `<option value="${f}">${f[0].toUpperCase() + f.slice(1)}</option>`).join('')}</select><select id="gear" aria-label="Transmission"><option value="">Any gearbox</option><option value="auto">Automatic</option><option value="manual">Manual</option></select><select id="sort" aria-label="Sort"><option value="default">Featured order</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option><option value="az">Name A–Z</option></select></div>
<div class="price-range"><label class="sr" for="price">Maximum daily price</label><input id="price" type="range" min="${step}" max="${top}" step="${step}" value="${top}"><output id="price-out">Any price</output></div>
<div class="seg" role="group" aria-label="View"><button data-view="grid" aria-pressed="true" aria-label="Grid view">${ico.grid}</button><button data-view="list" aria-pressed="false" aria-label="List view">${ico.list}</button></div>
</div>
<div class="cat-chips" role="group" aria-label="Car type"><button data-c="" aria-pressed="true">All cars</button>${collections.map((c) => `<button data-c="${c.slug}" aria-pressed="false">${esc(c.title)}</button>`).join('')}</div>
</div></div>
<section class="wrap" style="padding-bottom:clamp(64px,8vw,120px)">
<div class="results-bar"><strong id="count">${fleet.length} cars</strong><span class="trip-chip" id="trip-chip"><span></span><button aria-label="Clear trip details">×</button></span><button class="link" data-reset style="background:none;border:0;border-bottom:2px solid var(--gold)">Reset filters</button></div>
<div class="grid" id="fleet-grid">${fleet.map((c, i) => carCard(c, i)).join('')}</div>
<div class="empty" id="empty"><h2 class="h-md">No cars match those filters.</h2><p class="muted">Try clearing a filter, or tell us what you need and we’ll find it.</p><p><button class="btn btn--ink" data-reset>Reset filters</button> <a class="btn btn--wa" href="${wa('Hello Go-Wheels, I’m looking for a car but couldn’t find the right one on the site.')}" target="_blank" rel="noopener">${ico.wa} Ask on WhatsApp</a></p></div>
</section>`
	});
};

function detailPage(c) {
	const related = fleet.filter((x) => x.collection === c.collection && x.slug !== c.slug).slice(0, 3);
	const specs = [['Seats', seats(c.seats).replace(' seats', '')], ['Engine', c.cc], ['Fuel', c.fuel], ['Gearbox', c.gear], ['Code', c.code], ['Brand', c.brand]].filter(([, v]) => v);
	return layout({
		title: c.name, route: `/fleet/${c.slug}/`, ogImage: c.image,
		desc: `Hire the ${c.name} in Kenya from ${money(c.day)} per ${c.unit}. ${colTitle(c.collection)} with Go-Wheels.`,
		body: `<section class="page-head wrap" style="padding-bottom:20px"><p class="crumbs"><a href="/">Home</a> / <a href="/fleet/">Fleet</a> / <a href="/fleet/?c=${c.collection}">${esc(colTitle(c.collection))}</a> / ${esc(c.name)}</p></section>
<section class="wrap detail" style="padding-bottom:clamp(48px,6vw,88px)">
<div><div class="detail__img"><img src="${esc(c.image)}"${c.srcset ? ` srcset="${esc(c.srcset)}" sizes="(min-width:980px) 55vw, 94vw"` : ''} alt="${esc(c.name)}" fetchpriority="high"></div>
<p class="eyebrow" style="margin-top:36px">${esc(colTitle(c.collection))}</p><h1 class="h-lg">${esc(c.name)}</h1>
<dl class="specs">${specs.map(([k, v]) => `<div class="spec"><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
<p class="muted" style="margin-top:28px;max-width:60ch">To hire a car you only need a valid Driver’s License, National ID/Passport, and rental details. We deliver directly to your airport, home, or workplace in Nairobi, Mombasa, Nanyuki, and Naivasha.</p></div>
<aside class="detail__panel"><div class="panel">
<div class="price-big"><b>${c.dayMax ? `${money(c.day)} – ${Number(c.dayMax).toLocaleString('en-KE')}` : money(c.day)}</b><span class="muted">per ${c.unit}</span></div>
${c.month ? `<div class="price-month">${money(c.month)} per month</div>` : ''}
<form class="form-grid form-grid--2" data-enquiry data-intro="Hello Go-Wheels, I’d like to book the ${esc(c.name)}." data-subject="Booking enquiry – ${esc(c.name)}"><input type="hidden" data-label="Car" value="${esc(c.name)}">
${reserveFields()}${actions('Reserve on WhatsApp')}</form>
<a class="btn btn--sm" href="${tel(S.phones[0])}">${ico.phone} Call ${esc(S.phonesDisplay[0])}</a>
</div></aside></section>
${related.length ? `<section class="section dark"><div class="wrap"><div class="section-head"><div><p class="eyebrow">More like this</p><h2 class="h-lg">${esc(colTitle(c.collection))}</h2></div><a class="btn btn--gold" href="/fleet/?c=${c.collection}">See the collection ${ico.arrow}</a></div><div class="grid" style="color:var(--ink)">${related.map(carCard).join('')}</div></div></section>` : ''}`
	});
}

pages['/travel/'] = () => {
	const T = S.travel;
	return layout({
		title: 'Kenya travel & car hire packages', route: '/travel/', ogImage: T.hero.image,
		desc: 'Airport transfers, safari and game drives, 4×4 adventures, camping, cross-country trips and corporate transfers across Kenya.',
		body: `<section class="hero" style="padding-top:clamp(20px,3vw,40px)"><div class="wrap"><div class="banner" style="margin:0;max-width:none;min-height:min(70vh,640px);display:flex;flex-direction:column;justify-content:flex-end"><img src="${esc(T.hero.image)}" alt="" fetchpriority="high"><p class="eyebrow" style="color:var(--gold-bright)">Kenya travel packages</p><h1 class="h-xl" style="max-width:14ch">${esc(T.hero.title)}</h1><p>${esc(T.hero.text)}</p><div class="hero__cta"><a class="btn btn--wa" href="${wa(T.hero.waText)}" target="_blank" rel="noopener">${ico.wa} Plan my trip on WhatsApp</a><a class="btn btn--ghost-light" href="#quote">Request a custom quote</a></div></div></div></section>
<section class="section" style="padding-top:0"><div class="wrap"><div class="section-head"><div><p class="eyebrow">Explore travel packages</p><h2 class="h-lg">Eight ways to see Kenya.</h2></div><p class="lead muted" style="max-width:48ch">${esc(T.intro)}</p></div>
<div class="rows">${T.packages.map((p) => { const img = p.image || (bySlug[p.imageCar] || {}).image || ''; return `<article class="prow rv"><div class="prow__img"><img src="${esc(img)}" alt="${esc(p.title)}" loading="lazy"></div><div><h3>${esc(p.title)}</h3><p class="muted">${esc(p.text)}</p><p style="margin:18px 0 0;font-weight:600">Include:</p><ul class="ticks">${p.include.map((i) => `<li>${esc(i)}</li>`).join('')}</ul><div class="form-actions"><button class="btn btn--ink" data-reserve="${esc(p.title)}" data-title="Request a quote" data-sub="${esc(p.title)}">Request quote</button><a class="btn btn--wa" href="${wa(p.wa)}" target="_blank" rel="noopener">${ico.wa} Plan this trip</a></div></div></article>`; }).join('')}</div></div></section>
<section class="section dark"><div class="wrap cols2"><div><p class="eyebrow">Why Go-Wheels</p><h2 class="h-lg">${esc(T.why.title)}</h2><p class="lead muted" style="margin-top:20px">${esc(T.why.text)}</p></div><div class="cards3" style="grid-template-columns:1fr 1fr">${T.why.points.map((p) => `<div class="info"><h3>${esc(p)}</h3></div>`).join('')}</div></div></section>
<section class="section" id="quote"><div class="wrap cols2"><div><p class="eyebrow">Tell us about</p><h2 class="h-lg">Your trip</h2><p class="lead muted" style="margin-top:20px">${esc(T.formIntro)}</p></div>
<form class="form-grid form-grid--2" data-enquiry data-intro="Hello Go-Wheels, I’d like help planning a trip in Kenya." data-subject="Kenya trip enquiry">
${field({ label: 'Full name', req: true })}${field({ label: 'Email', type: 'email' })}${field({ label: 'WhatsApp number', type: 'tel', req: true })}${field({ label: 'Arrival date', type: 'date', trip: 'from' })}${field({ label: 'Where are you travelling in Kenya?', full: true })}${Object.entries(T.options).map(([k, v]) => field({ label: k, options: v })).join('')}${actions('Send trip details on WhatsApp')}</form></div></section>`
	});
};

pages['/earn/'] = () => {
	const E = S.earn;
	return layout({
		title: 'Earn with my car', route: '/earn/',
		desc: 'Lease your car to Go-Wheels and earn guaranteed monthly payouts, with full fleet management in Nairobi, Mombasa, Nanyuki and Naivasha.',
		body: `${pageHead('Earn with my car', E.title, E.lead)}
<section class="section" style="padding-top:0"><div class="wrap cols2"><div class="rv"><p class="eyebrow">${esc(E.subTitle)}</p><p class="lead">${esc(E.sub)}</p><p><a class="btn btn--ink" href="#submit">Lease my car today ${ico.arrow}</a></p></div><div class="rv"><h2 class="h-md" style="margin-bottom:14px">${esc(E.howTitle)}</h2><p class="muted">${esc(E.how)}</p></div></div></section>
<section class="section dark"><div class="wrap"><div class="section-head"><h2 class="h-lg">Four steps to earning</h2></div><div class="cards3" style="grid-template-columns:repeat(auto-fit,minmax(230px,1fr))">${E.steps.map((s, i) => `<div class="info rv"><p class="step__n" style="color:var(--gold-bright);margin:0 0 14px">0${i + 1}</p><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></div>`).join('')}</div></div></section>
<section class="section"><div class="wrap"><div class="section-head"><div><p class="eyebrow">Benefits of car leasing with Go-Wheels</p><h2 class="h-lg">${esc(E.whyTitle)}</h2></div><p class="lead muted" style="max-width:52ch">${esc(E.benefitsLead)}</p></div><p class="muted" style="max-width:70ch">${esc(E.why)}</p>
<div class="cards3" style="margin-top:28px">${E.benefits.map(([t, x]) => `<div class="info rv"><h3>${esc(t)}</h3><p>${esc(x)}</p></div>`).join('')}</div><p class="lead" style="margin-top:32px;font-weight:500;max-width:60ch">${esc(E.summary)}</p></div></section>
<section class="section" style="padding-top:0"><div class="wrap cols2"><div><p class="eyebrow">What we lease</p><h2 class="h-lg">Our product portfolio</h2><ul class="ticks" style="margin-top:28px">${E.portfolio.map((p) => `<li>${esc(p)}</li>`).join('')}</ul></div>
<div><p class="eyebrow">Sample earning</p><table class="table"><thead><tr><th>Car type</th><th>Monthly payout (KES)</th></tr></thead><tbody>${E.earnings.map(([a, b]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</tbody></table><p class="form-note" style="margin-top:14px">${esc(E.onboarding)}</p></div></div></section>
<section class="section dark" id="submit"><div class="wrap cols2"><div><p class="eyebrow">Submit your car</p><h2 class="h-lg">${esc(E.formTitle)}</h2><p class="lead muted" style="margin-top:20px">${esc(E.formText)}</p></div>
<form class="form-grid form-grid--2" data-enquiry data-intro="Hello Go-Wheels, I’d like to lease my car and earn." data-subject="Earn with my car: car submission">
${field({ label: 'Name', req: true })}${field({ label: 'Email', type: 'email' })}${field({ label: 'Phone number', type: 'tel', req: true })}${field({ label: 'Car brand', options: E.brands })}${field({ label: 'Car model' })}${field({ label: 'Year of manufacture', type: 'number' })}${field({ label: 'Location', full: true })}${field({ label: 'Additional note', rows: 3, full: true })}${actions('Submit on WhatsApp')}</form></div></section>`
	});
};

pages['/rent-to-own/'] = () => {
	const R = S.rto;
	return layout({
		title: 'Rent to own a car in Kenya', route: '/rent-to-own/',
		desc: R.intro[0],
		body: `${pageHead('Rent to own', R.title, R.sub)}
<section class="section" style="padding-top:0"><div class="wrap cols2"><div class="rv"><p class="eyebrow">${esc(R.heading)}</p>${R.intro.map((p, i) => `<p class="${i === 0 ? 'lead' : 'muted'}">${esc(p)}</p>`).join('')}</div>
<div class="rv"><p class="eyebrow">How it works</p><ol class="ticks" style="list-style:none">${R.how.map(([t, x]) => `<li><span><strong>${esc(t)}</strong> – ${esc(x)}</span></li>`).join('')}</ol></div></div></section>
<section class="section dark"><div class="wrap"><div class="section-head"><h2 class="h-lg">${esc(R.idealTitle)}:</h2></div><div class="cards3">${R.ideal.map(([t, x]) => `<div class="info rv"><h3>${esc(t)}</h3><p>${esc(x)}</p></div>`).join('')}</div></div></section>
<section class="section"><div class="wrap"><div class="cards3">${R.trust.map(([t, x]) => `<div class="info rv"><h3>${esc(t)}</h3><p>${esc(x)}</p></div>`).join('')}</div>
<h2 class="h-md" style="margin:56px 0 20px">How it works</h2><ol class="flow">${R.flow.map((f) => `<li>${esc(f)}</li>`).join('')}</ol></div></section>
<section class="section dark" id="quote"><div class="wrap cols2"><div><p class="eyebrow">Free quote</p><h2 class="h-lg">${esc(R.formTitle)}</h2><p class="lead muted" style="margin-top:20px">${esc(R.cta.title)} ${esc(R.cta.text)}</p><p><a class="btn btn--ghost-light" href="${tel(S.phones[0])}">${ico.phone} ${esc(S.phonesDisplay[0])}</a></p></div>
<form class="form-grid" data-enquiry data-intro="Hello Go-Wheels, I’d like a free rent-to-own quote." data-subject="Rent-to-own quote">${field({ label: 'Name', req: true })}${field({ label: 'Email', type: 'email' })}${field({ label: 'Message', rows: 4 })}${actions('Request quote on WhatsApp')}</form></div></section>`
	});
};

pages['/import/'] = () => {
	const I = S.import;
	return layout({
		title: 'Car import services', route: '/import/', desc: I.lead,
		body: `${pageHead('Car import', I.title, I.lead)}
<section class="section" style="padding-top:0"><div class="wrap cols2"><div class="rv"><p class="eyebrow">${esc(I.headline)}</p><h2 class="h-md" style="margin-bottom:14px">${esc(I.custom)}</h2><p class="lead muted">${esc(I.customText)}</p>
<h3 class="h-md" style="margin:36px 0 10px;font-size:1.2rem">We import from</h3><div class="chips">${I.from.map((f) => `<span class="chip">${esc(f)}</span>`).join('')}</div>
<h3 class="h-md" style="margin:30px 0 6px;font-size:1.2rem">Services include</h3><ul class="ticks">${I.services.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
<form class="panel form-grid form-grid--2" data-enquiry data-intro="Hello Go-Wheels, I’d like help importing a car." data-subject="Car import enquiry">${field({ label: 'Name', req: true })}${field({ label: 'Phone number', type: 'tel', req: true })}${field({ label: 'Import from', options: I.from })}${field({ label: 'Make', options: S.earn.brands.filter((b) => b !== 'Land Rover/Range Rover') })}${field({ label: 'Model / year wanted', full: true })}${field({ label: 'Additional note (optional)', rows: 3, full: true })}${actions('Make appointment on WhatsApp')}</form></div></section>`
	});
};

pages['/about/'] = () => {
	const A = S.about.page;
	return layout({
		title: 'About us', route: '/about/', desc: A.intro,
		body: `${pageHead('About us', A.title, A.intro)}
<section class="section" style="padding-top:0"><div class="wrap"><div class="stats" style="margin-top:0">${S.about.stats.map((s) => `<div class="stat"><b data-count="${s.n}">${s.n}</b><span>${s.l}</span></div>`).join('')}</div></div></section>
<section class="section dark"><div class="wrap about"><div class="rv"><p class="eyebrow">Our drivers</p><h2 class="h-lg">Meet our top drivers</h2><p class="lead muted" style="margin-top:24px">${esc(A.drivers)}</p></div><div class="about__imgs rv"><img src="${esc(S.about.images[0])}" alt="" loading="lazy"><img src="${esc(S.about.images[1])}" alt="" loading="lazy"></div></div></section>
<section class="section"><div class="wrap cols2"><div><p class="eyebrow">Why choose Go-Wheels</p><h2 class="h-lg">Why choose Go-Wheels Car Hire?</h2></div><ul class="ticks">${S.whyChoose.map((w) => `<li>${esc(w)}</li>`).join('')}</ul></div></section>
<section class="section" style="padding-top:0"><div class="banner rv"><img src="${esc(S.banner.image)}" alt="" loading="lazy"><h2 class="h-lg" style="max-width:14ch">${esc(S.banner.title)}</h2><p>${esc(S.banner.text)}</p><a class="btn btn--gold" href="/fleet/">Book a car ${ico.arrow}</a></div></section>`
	});
};

pages['/journal/'] = () => layout({
	title: 'Journal', route: '/journal/', desc: 'Car hire guides, prices, travel tips and news from Go-Wheels in Kenya.',
	body: `${pageHead('Journal', 'Latest news &amp; insights')}
<section class="wrap" style="padding-bottom:clamp(64px,8vw,120px)"><div class="results-bar"><div class="search" style="width:min(100%,420px)"><label class="sr" for="jq">Search articles</label>${ico.search}<input id="jq" type="search" placeholder="Search articles" autocomplete="off"></div><span id="jcount" class="muted">${posts.length} articles</span></div>
<div class="posts">${posts.map(postCard).join('')}</div><p class="muted" style="margin-top:36px">Articles open on the Go-Wheels blog.</p></section>`
});

pages['/contact/'] = () => layout({
	title: 'Contact us', route: '/contact/', desc: `Call ${S.phonesDisplay[0]}, WhatsApp or email ${S.email}. ${S.address}`,
	body: `${pageHead('Contact us', S.contact.title)}
<section class="section" style="padding-top:0"><div class="wrap cols2"><div><div class="contact-cards">
<a class="cc" href="${tel(S.phones[0])}"><span class="k">Phone number</span><b>${esc(S.phonesDisplay[0])}</b></a><a class="cc" href="${tel(S.phones[1])}"><span class="k">Phone number</span><b>${esc(S.phonesDisplay[1])}</b></a>
<a class="cc" href="${wa('Hello Go-Wheels, I’m interested in your car hire services.')}" target="_blank" rel="noopener"><span class="k">WhatsApp</span><b>Chat with us</b></a>
<a class="cc" href="mailto:${S.email}"><span class="k">Email</span><b>${S.email}</b></a>
<div class="cc"><span class="k">Our location</span><b>${esc(S.address)}</b></div>
<div class="cc"><span class="k">Working hours</span><b>${esc(S.hoursVisibleOnContactPage)}</b></div></div></div>
<form class="panel form-grid" data-enquiry data-intro="Hello Go-Wheels," data-subject="Website enquiry"><h2 class="h-md">${esc(S.contact.title)}</h2>${field({ label: 'Name', req: true })}${field({ label: 'Phone', type: 'tel', req: true })}${field({ label: 'Email', type: 'email' })}${field({ label: 'Message', rows: 4 })}${actions('Send on WhatsApp')}</form></div>
<div class="wrap" style="margin-top:48px"><div class="map"><iframe src="${esc(S.mapEmbed)}" title="Go-Wheels location map" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe></div></div></section>`
});

pages['/faq/'] = () => layout({
	title: 'FAQs', route: '/faq/', desc: S.faqIntro,
	body: `${pageHead('FAQs', 'Frequently asked questions.', S.faqIntro)}<section class="wrap" style="padding-bottom:clamp(64px,8vw,120px);max-width:960px">${faqHtml()}<p style="margin-top:40px"><a class="btn btn--wa" href="${wa('Hello Go-Wheels, I have a question.')}" target="_blank" rel="noopener">${ico.wa} Ask us on WhatsApp</a></p></section>`
});

const notFound = () => layout({ title: 'Page not found', route: '/404', desc: 'Page not found', body: `<section class="wrap section" style="min-height:60vh"><p class="eyebrow">404</p><h1 class="h-xl">Wrong turn.</h1><p class="lead muted" style="margin-top:24px">That page doesn’t exist. Try the fleet, or call ${esc(S.phonesDisplay[0])}.</p><p style="margin-top:24px"><a class="btn btn--ink" href="/fleet/">Browse the fleet</a> <a class="btn" href="/">Home</a></p></section>` });

/* ---------------- write ---------------- */
fs.rmSync(DIST, { recursive: true, force: true });
const write = (route, html) => {
	const file = route === '/404' ? path.join(DIST, '404.html') : path.join(DIST, route, 'index.html');
	fs.mkdirSync(path.dirname(file), { recursive: true });
	fs.writeFileSync(file, html);
};
let n = 0;
for (const [route, fn] of Object.entries(pages)) { write(route, fn()); n++; }
for (const c of fleet) { write(`/fleet/${c.slug}/`, detailPage(c)); n++; }
write('/404', notFound());
fs.cpSync(path.join(ROOT, 'assets'), path.join(DIST, 'assets'), { recursive: true });
fs.writeFileSync(path.join(DIST, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
console.log(`built ${n + 1} pages, ${fleet.length} vehicles, ${posts.length} articles`);
warnings.forEach((w) => console.log('note:', w));
