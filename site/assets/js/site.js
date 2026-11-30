/* Go-Wheels: front-end behaviour. No dependencies. Every enhancement is optional. */
(function () {
	'use strict';
	var d = document, root = d.documentElement;
	var CFG = window.GW || { whatsapp: '254793373705', email: 'info@gowheels.co.ke' };
	var $ = function (s, c) { return (c || d).querySelector(s); };
	var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
	var store = {
		get: function (k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch (e) { return null; } },
		set: function (k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
		del: function (k) { try { sessionStorage.removeItem(k); } catch (e) {} }
	};
	root.classList.remove('no-js');

	/* ---- Header shadow ---- */
	var tick = false;
	function onScroll() { if (!tick) { tick = true; requestAnimationFrame(function () { root.classList.toggle('scrolled', scrollY > 8); tick = false; }); } }
	addEventListener('scroll', onScroll, { passive: true }); onScroll();

	/* ---- Full-screen menu ---- */
	var ov = $('#overlay'), openers = $$('[data-menu]');
	function menu(open) {
		if (!ov) return;
		ov.classList.toggle('open', open);
		ov.setAttribute('aria-hidden', open ? 'false' : 'true');
		openers.forEach(function (b) { b.setAttribute('aria-expanded', open ? 'true' : 'false'); });
		d.body.style.overflow = open ? 'hidden' : '';
		if (open) { var f = $('a, button', ov); f && f.focus(); } else if (openers[0]) { openers[0].focus(); }
	}
	openers.forEach(function (b) { b.addEventListener('click', function () { menu(!ov.classList.contains('open')); }); });
	$$('[data-menu-close]').forEach(function (b) { b.addEventListener('click', function () { menu(false); }); });
	if (ov) $$('a', ov).forEach(function (a) { a.addEventListener('click', function () { menu(false); }); });

	/* ---- Trip details (from the homepage finder) ---- */
	function fmtDate(v) { if (!v) return ''; var p = v.split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : v; }
	function tripFromUrl() {
		var q = new URLSearchParams(location.search), t = store.get('gw_trip') || {};
		['from', 'to', 'town'].forEach(function (k) { if (q.get(k)) t[k] = q.get(k); });
		if (q.get('from') || q.get('to') || q.get('town')) store.set('gw_trip', t);
		return t;
	}
	var trip = tripFromUrl();

	/* ---- WhatsApp / email enquiries ---- */
	function waUrl(text) { return 'https://wa.me/' + CFG.whatsapp + '?text=' + encodeURIComponent(text); }
	function mailUrl(subject, text) { return 'mailto:' + CFG.email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(text); }
	function compose(form) {
		var lines = [form.getAttribute('data-intro') || 'Hello Go-Wheels,'];
		var subject = form.getAttribute('data-subject') || 'Enquiry';
		$$('[data-label]', form).forEach(function (el) {
			var v = (el.value || '').trim();
			if (v && el.type !== 'submit') lines.push(el.getAttribute('data-label') + ': ' + (el.type === 'date' ? fmtDate(v) : v));
		});
		return { text: lines.join('\n'), subject: subject };
	}
	function bindForm(form) {
		var mode = 'wa';
		$$('[data-send]', form).forEach(function (b) { b.addEventListener('click', function () { mode = b.getAttribute('data-send'); }); });
		form.addEventListener('submit', function (e) {
			e.preventDefault();
			if (!form.reportValidity()) return;
			var m = compose(form);
			var url = mode === 'mail' ? mailUrl(m.subject, m.text) : waUrl(m.text);
			if (mode === 'mail') { location.href = url; } else { window.open(url, '_blank', 'noopener'); }
			var ok = $('.form-ok', form); if (ok) { ok.classList.add('show'); }
			mode = 'wa';
		});
		/* prefill from the saved trip */
		['from', 'to'].forEach(function (k) { var el = $('[data-trip="' + k + '"]', form); if (el && trip[k] && !el.value) el.value = trip[k]; });
		var tw = $('[data-trip="town"]', form); if (tw && trip.town && !tw.value) tw.value = trip.town;
	}
	$$('form[data-enquiry]').forEach(bindForm);

	/* ---- Drawer ---- */
	var dr = $('#drawer'), scrim = $('#scrim'), lastFocus;
	function drawer(open, opts) {
		if (!dr) return;
		if (open) {
			lastFocus = d.activeElement; opts = opts || {};
			$('#drawer-title').textContent = opts.title || 'Reserve this car';
			$('#drawer-sub').textContent = opts.sub || '';
			var form = $('form', dr);
			form.setAttribute('data-subject', 'Booking enquiry' + (opts.car ? ' – ' + opts.car : ''));
			var car = $('[data-label="Car"]', form); if (car) car.value = opts.car || '';
			['from', 'to'].forEach(function (k) { var el = $('[data-trip="' + k + '"]', form); if (el && trip[k]) el.value = trip[k]; });
			var tw = $('[data-trip="town"]', form); if (tw && trip.town) tw.value = trip.town;
			var ok = $('.form-ok', form); ok && ok.classList.remove('show');
		}
		dr.classList.toggle('open', open); scrim.classList.toggle('open', open);
		dr.setAttribute('aria-hidden', open ? 'false' : 'true');
		d.body.style.overflow = open ? 'hidden' : '';
		if (open) { setTimeout(function () { var f = $('input', dr); f && f.focus(); }, 380); } else if (lastFocus) { lastFocus.focus(); }
	}
	d.addEventListener('click', function (e) {
		var b = e.target.closest && e.target.closest('[data-reserve]');
		if (b) { e.preventDefault(); drawer(true, { car: b.getAttribute('data-reserve'), title: b.getAttribute('data-title') || 'Reserve this car', sub: b.getAttribute('data-sub') || '' }); }
		if (e.target.closest && e.target.closest('[data-drawer-close]')) drawer(false);
	});
	addEventListener('keydown', function (e) { if (e.key === 'Escape') { drawer(false); menu(false); } });

	/* ---- Homepage finder: remember the trip, then go to the fleet ---- */
	var finder = $('#finder');
	if (finder) finder.addEventListener('submit', function () {
		var f = new FormData(finder); store.set('gw_trip', { from: f.get('from') || '', to: f.get('to') || '', town: f.get('town') || '' });
	});

	/* ---- Fleet filtering ---- */
	var grid = $('#fleet-grid');
	if (grid) {
		var cards = $$('.car', grid), q = $('#q'), chips = $$('[data-c]'), fuel = $('#fuel'), gear = $('#gear'), sortEl = $('#sort'), pr = $('#price'), prOut = $('#price-out'), count = $('#count'), empty = $('#empty'), tc = $('#trip-chip');
		var maxP = pr ? +pr.max : 0, state = { c: '', q: '', fuel: '', gear: '', sort: 'default', p: maxP, view: 'grid' };
		var url = new URLSearchParams(location.search);
		if (url.get('c')) state.c = url.get('c');
		if (url.get('q')) { state.q = url.get('q'); if (q) q.value = state.q; }
		var order = cards.map(function (c, i) { c._i = i; return c; });
		function money(n) { return 'KSh ' + n.toLocaleString('en-KE'); }
		function apply() {
			var vis = 0, term = state.q.toLowerCase();
			cards.forEach(function (c) {
				var ds = c.dataset, show = true;
				if (state.c && ds.c !== state.c) show = false;
				if (term && (ds.name + ' ' + ds.brand + ' ' + ds.code).toLowerCase().indexOf(term) < 0) show = false;
				if (state.fuel && ds.fuel.toLowerCase().indexOf(state.fuel) < 0) show = false;
				if (state.gear && ds.gear.toLowerCase().indexOf(state.gear) < 0) show = false;
				if (+ds.day > state.p) show = false;
				c.hidden = !show; if (show) vis++;
			});
			var sorted = order.slice();
			if (state.sort === 'low') sorted.sort(function (a, b) { return +a.dataset.day - +b.dataset.day; });
			if (state.sort === 'high') sorted.sort(function (a, b) { return +b.dataset.day - +a.dataset.day; });
			if (state.sort === 'az') sorted.sort(function (a, b) { return a.dataset.name.localeCompare(b.dataset.name); });
			sorted.forEach(function (c) { grid.appendChild(c); });
			count.textContent = vis + (vis === 1 ? ' car' : ' cars');
			empty.classList.toggle('show', vis === 0);
			chips.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-c') === state.c ? 'true' : 'false'); });
			if (prOut && pr) prOut.textContent = state.p >= maxP ? 'Any price' : 'Up to ' + money(state.p);
			var u = new URLSearchParams(); if (state.c) u.set('c', state.c); if (state.q) u.set('q', state.q);
			try { history.replaceState(null, '', location.pathname + (u.toString() ? '?' + u : '')); } catch (e) {}
		}
		chips.forEach(function (b) { b.addEventListener('click', function () { state.c = b.getAttribute('data-c'); apply(); }); });
		q && q.addEventListener('input', function () { state.q = q.value.trim(); apply(); });
		fuel && fuel.addEventListener('change', function () { state.fuel = fuel.value; apply(); });
		gear && gear.addEventListener('change', function () { state.gear = gear.value; apply(); });
		sortEl && sortEl.addEventListener('change', function () { state.sort = sortEl.value; apply(); });
		pr && pr.addEventListener('input', function () { state.p = +pr.value; apply(); });
		$$('[data-view]').forEach(function (b) { b.addEventListener('click', function () {
			state.view = b.getAttribute('data-view'); grid.classList.toggle('list', state.view === 'list');
			$$('[data-view]').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
		}); });
		$$('[data-reset]').forEach(function (b) { b.addEventListener('click', function () {
			state = { c: '', q: '', fuel: '', gear: '', sort: 'default', p: maxP, view: state.view };
			if (q) q.value = ''; if (fuel) fuel.value = ''; if (gear) gear.value = ''; if (sortEl) sortEl.value = 'default'; if (pr) pr.value = maxP; apply();
		}); });
		if (tc && (trip.from || trip.to || trip.town)) {
			var bits = []; if (trip.town) bits.push(trip.town); if (trip.from) bits.push(fmtDate(trip.from) + (trip.to ? ' → ' + fmtDate(trip.to) : ''));
			$('span', tc).textContent = 'Your trip: ' + bits.join(' · '); tc.classList.add('show');
			$('button', tc).addEventListener('click', function () { store.del('gw_trip'); trip = {}; tc.classList.remove('show'); });
		}
		apply();
	}

	/* ---- Journal search ---- */
	var js = $('#jq'), posts = $$('.post[data-t]');
	if (js && posts.length) {
		var jc = $('#jcount');
		js.addEventListener('input', function () {
			var t = js.value.trim().toLowerCase(), n = 0;
			posts.forEach(function (p) { var s = !t || p.dataset.t.indexOf(t) > -1; p.hidden = !s; if (s) n++; });
			if (jc) jc.textContent = n + (n === 1 ? ' article' : ' articles');
		});
	}

	/* ---- Reveal on scroll ---- */
	var rv = $$('.rv');
	if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
		var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
		rv.forEach(function (el) { io.observe(el); });
		/* never leave content hidden after a fast jump */
		var sw = false;
		addEventListener('scroll', function () { if (sw) return; sw = true; requestAnimationFrame(function () { sw = false; rv.forEach(function (el) { if (!el.classList.contains('in') && el.getBoundingClientRect().top < innerHeight) el.classList.add('in'); }); }); }, { passive: true });
		setTimeout(function () { rv.forEach(function (el) { if (el.getBoundingClientRect().top < innerHeight) el.classList.add('in'); }); }, 1200);
	} else { rv.forEach(function (el) { el.classList.add('in'); }); }
})();

/* ---- v2 polish: scroll progress, count-up, cursor spotlight ---- */
(function () {
	'use strict';
	var d = document, bar = d.querySelector('.progress');
	var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
	if (bar) {
		var t = false;
		var upd = function () { var h = d.documentElement.scrollHeight - innerHeight; bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, scrollY / h) : 0) + ')'; t = false; };
		addEventListener('scroll', function () { if (!t) { t = true; requestAnimationFrame(upd); } }, { passive: true }); upd();
	}
	/* count-up for stats such as "300+" */
	var nums = [].slice.call(d.querySelectorAll('[data-count]'));
	if (nums.length && 'IntersectionObserver' in window && !reduce) {
		var io = new IntersectionObserver(function (es) {
			es.forEach(function (e) {
				if (!e.isIntersecting) return; io.unobserve(e.target);
				var el = e.target, txt = el.getAttribute('data-count'), n = parseFloat(txt.replace(/[^\d.]/g, '')), suf = txt.replace(/[\d.,]/g, ''), t0 = performance.now(), dur = 1400;
				(function step(now) { var p = Math.min(1, (now - t0) / dur), v = Math.round(n * (1 - Math.pow(1 - p, 3))); el.textContent = v + suf; if (p < 1) requestAnimationFrame(step); })(t0);
			});
		}, { threshold: 0.6 });
		nums.forEach(function (n) { io.observe(n); });
	}
	/* spotlight follows the pointer on cards */
	if (!reduce && matchMedia('(hover: hover)').matches) {
		d.addEventListener('pointermove', function (e) {
			var c = e.target.closest && e.target.closest('.car, .tile, .info'); if (!c) return;
			var r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px');
		}, { passive: true });
	}
})();
