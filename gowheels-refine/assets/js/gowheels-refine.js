/*!
 * Go-Wheels Refine: behaviour layer.
 * No dependencies. Every enhancement is optional: if this file fails to
 * load, the site keeps working exactly as before.
 */
(function () {
	'use strict';

	var doc = document;
	var root = doc.documentElement;
	var body = doc.body;
	var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	function ready(fn) {
		if (doc.readyState !== 'loading') { fn(); } else { doc.addEventListener('DOMContentLoaded', fn); }
	}

	/* ---------------------------------------------------------------
	 * 1. Header: add a soft shadow once the page has scrolled.
	 * ------------------------------------------------------------- */
	function headerState() {
		var ticking = false;
		function update() {
			body.classList.toggle('gw-scrolled', window.scrollY > 24);
			ticking = false;
		}
		window.addEventListener('scroll', function () {
			if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
		}, { passive: true });
		update();
	}

	/* ---------------------------------------------------------------
	 * 2. WhatsApp links: "+2540793…" / "2540793…" are invalid on WhatsApp.
	 *    This repeats the inline footer fix for links injected later
	 *    (popups, the chat widget's own button).
	 * ------------------------------------------------------------- */
	var WA_BAD = /(wa\.me\/|phone=)\+?2540(\d{9})/;
	function fixWaHref(a) {
		var href = a.getAttribute('href');
		if (href && WA_BAD.test(href)) {
			a.setAttribute('href', href.replace(WA_BAD, '$1254$2'));
		}
	}
	function whatsappLinks() {
		doc.querySelectorAll('a[href*="wa.me/"], a[href*="whatsapp.com/send"]').forEach(fixWaHref);
		// The chat widget can open its own URL. Correct it at click time.
		doc.addEventListener('click', function (e) {
			var a = e.target.closest && e.target.closest('a[href*="wa.me/"], a[href*="whatsapp.com/send"]');
			if (a) { fixWaHref(a); }
		}, true);
		var origOpen = window.open;
		window.open = function (url) {
			if (typeof url === 'string' && WA_BAD.test(url)) {
				arguments[0] = url.replace(WA_BAD, '$1254$2');
			}
			return origOpen.apply(window, arguments);
		};
	}

	/* ---------------------------------------------------------------
	 * 3. Contrast: the brand ochre (#A47C1B) behind white text measures
	 *    3.8:1. Tag those elements so CSS can use the slightly deeper
	 *    #8F6C17 (4.9:1). The hue stays the same.
	 * ------------------------------------------------------------- */
	function goldContrast() {
		var GOLD = 'rgb(164, 124, 27)';
		var nodes = doc.querySelectorAll('.elementor-button, .elementkit-nav-link, .ekit-accordion--toggler, .elementskit-card-body, .elementor-heading-title, .elementor-icon-list-text, .elementor-widget-text-editor, .elementor-breadcrumbs, .elementor-widget-container > p');
		nodes.forEach(function (el) {
			var cs = window.getComputedStyle(el);
			if (cs.backgroundColor === GOLD) { el.classList.add('gw-gold-bg'); }
			else if (cs.color === GOLD) { el.classList.add('gw-gold-ink'); }
		});
		// Kit primary (champagne #C8A951) behind white text or icons: 2.3:1.
		// Tag them so CSS can switch the foreground to ink.
		var CHAMP = 'rgb(200, 169, 81)';
		doc.querySelectorAll('.elementor-button, .elementor-icon, .wpcf7-submit').forEach(function (el) {
			var cs = window.getComputedStyle(el);
			if (cs.backgroundColor === CHAMP && /^rgb\(25[0-5], 25[0-5], 25[0-5]\)$/.test(cs.color)) { el.classList.add('gw-champ-bg'); }
		});
		// Gold section bands (inner page titles and similar).
		doc.querySelectorAll('.elementor-section, .e-con').forEach(function (el) {
			if (window.getComputedStyle(el).backgroundColor === GOLD) { el.classList.add('gw-gold-band'); }
		});
	}

	/* ---------------------------------------------------------------
	 * 4. Accessible names for icon-only controls.
	 * ------------------------------------------------------------- */
	function accessibleNames() {
		var label = function (sel, text) {
			doc.querySelectorAll(sel).forEach(function (el) {
				if (!el.getAttribute('aria-label') && !el.textContent.trim()) { el.setAttribute('aria-label', text); }
			});
		};
		label('.elementskit-menu-hamburger', 'Open menu');
		label('.elementskit-menu-close', 'Close menu');
		label('.swiper-button-prev, .ekit-navigation-prev, [class*="slick-prev"]', 'Previous');
		label('.swiper-button-next, .ekit-navigation-next, [class*="slick-next"]', 'Next');
		doc.querySelectorAll('a.elementor-social-icon').forEach(function (a) {
			if (a.getAttribute('aria-label')) { return; }
			var m = (a.className.match(/elementor-social-icon-([a-z0-9-]+)/) || [])[1];
			if (m) { a.setAttribute('aria-label', m.replace(/^ti-/, '').replace(/-/g, ' ')); }
		});
		// The close button literally reads "X"; screen readers should hear the action.
		doc.querySelectorAll('.elementskit-menu-close').forEach(function (b) {
			if (b.textContent.trim() === 'X') { b.setAttribute('aria-label', 'Close menu'); }
		});
	}

	/* ---------------------------------------------------------------
	 * 5. Subtle reveal on scroll. Only for content that starts below
	 *    the fold, and only when it doesn't already use an Elementor
	 *    entrance animation. Nothing visible ever flickers.
	 * ------------------------------------------------------------- */
	function reveal() {
		if (reduceMotion || !('IntersectionObserver' in window)) { return; }
		var selector = [
			'.elementor-widget-heading',
			'.elementor-widget-text-editor',
			'.elementor-widget-image',
			'.elementor-widget-icon-box',
			'.elementor-widget-image-box',
			'.elementor-widget-elementskit-blog-posts .col-lg-4',
			'.woocommerce ul.products li.product'
		].join(',');
		var fold = window.innerHeight * 0.92;
		var items = [];
		doc.querySelectorAll(selector).forEach(function (el) {
			if (el.closest('.elementor-location-header, .elementor-location-footer, .elementor-location-popup, .elementor-invisible, .animated, [data-settings*="_animation"], .swiper, .elementor-sticky, [data-settings*="sticky"], .elementor-motion-effects-element')) { return; }
			if (el.getBoundingClientRect().top < fold) { return; }
			el.classList.add('gw-reveal');
			items.push(el);
		});
		if (!items.length) { return; }
		var io = new IntersectionObserver(function (entries) {
			entries.forEach(function (entry) {
				if (entry.isIntersecting) {
					entry.target.classList.add('gw-reveal--in');
					io.unobserve(entry.target);
				}
			});
		}, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
		items.forEach(function (el) { io.observe(el); });
		// Safety net: a fast jump (End key, anchor link, scroll restore) can skip
		// the observer. On every scroll, reveal anything at or above the bottom
		// of the viewport so content can never stay hidden.
		var pending = items.length, raf = false;
		function sweep() {
			raf = false;
			var vh = window.innerHeight;
			items.forEach(function (el) {
				if (!el.classList.contains('gw-reveal--in') && el.getBoundingClientRect().top < vh) {
					el.classList.add('gw-reveal--in');
				}
			});
		}
		window.addEventListener('scroll', function () {
			if (!raf) { raf = true; window.requestAnimationFrame(sweep); }
		}, { passive: true });
		window.addEventListener('beforeprint', function () { items.forEach(function (el) { el.classList.add('gw-reveal--in'); }); });
		setTimeout(sweep, 1500);
	}

	/* ---------------------------------------------------------------
	 * 6. Mobile action bar: hide it while the mobile menu is open and
	 *    on the checkout page, where it would compete with payment.
	 * ------------------------------------------------------------- */
	function actionBar() {
		var bar = doc.querySelector('.gw-actionbar');
		if (!bar) { return; }
		if (body.classList.contains('woocommerce-checkout') || body.classList.contains('woocommerce-cart')) {
			bar.hidden = true;
			return;
		}
		root.classList.add('gw-has-actionbar');
		var menu = doc.querySelector('.elementskit-menu-container, .elementskit-menu-offcanvas-elements');
		if (menu && 'MutationObserver' in window) {
			var sync = function () {
				var open = menu.classList.contains('active') || menu.classList.contains('elementskit-menu-offcanvas-elements--active');
				bar.classList.toggle('gw-actionbar--hidden', open);
			};
			new MutationObserver(sync).observe(menu, { attributes: true, attributeFilter: ['class'] });
		}
	}

	/* ---------------------------------------------------------------
	 * 7. Empty filter options on Hire a Car ("Economy Cars (0)",
	 *    "BMW (0)"): mark them so CSS can mute them. They are not
	 *    removed; the owner decides whether to delete them.
	 * ------------------------------------------------------------- */
	function emptyFilters() {
		doc.querySelectorAll('.wpc-filters-section li, .wpc-term-item').forEach(function (li) {
			var c = li.querySelector('.wpc-term-count-value, .wpc-term-count');
			if (c && /^\(?\s*0\s*\)?$/.test(c.textContent.trim())) { li.classList.add('gw-empty-term'); }
		});
	}

	ready(function () {
		var steps = [headerState, whatsappLinks, goldContrast, accessibleNames, actionBar, emptyFilters, reveal];
		steps.forEach(function (fn) { try { fn(); } catch (err) { if (window.console) { console.warn('[gowheels-refine]', fn.name, err); } } });
		root.classList.add('gw-ready');
	});
})();
