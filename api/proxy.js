/**
 * Go-Wheels preview.
 *
 * Fetches the real page from gowheels.co.ke and returns it with the
 * gowheels-refine styling applied. Nothing is stored or modified at the
 * origin. This is a preview only: it is marked noindex, and form
 * submissions still go to the real site. The production site stays on
 * WordPress; install the plugin there (see DEPLOY.md).
 */
const ORIGIN = 'https://gowheels.co.ke';

const FONTS =
  'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Inter:wght@400;500;600&family=Poppins:wght@500;600;700&display=swap';

// Same markup the plugin prints in wp_footer (numbers already published on the site).
const ACTION_BAR = `<nav class="gw-actionbar" aria-label="Quick contact">
<a class="gw-actionbar__item" href="tel:+254793373705"><svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20"><path fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" d="M5 3.5h3.2l1.6 4.3-2.1 1.4a11 11 0 0 0 7.1 7.1l1.4-2.1 4.3 1.6V19a1.5 1.5 0 0 1-1.6 1.5A16.5 16.5 0 0 1 3.5 5.1 1.5 1.5 0 0 1 5 3.5Z"/></svg><span>Call</span></a>
<a class="gw-actionbar__item" href="https://wa.me/254793373705?text=Hello%20%F0%9F%91%8B%20Go-Wheels%20%E2%80%93%20I%E2%80%99m%20interested%20in%20your%20car%20hire%20services." target="_blank" rel="noopener"><svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20"><path fill="currentColor" d="M12 2.2a9.7 9.7 0 0 0-8.3 14.8L2.3 21.8l4.9-1.3A9.7 9.7 0 1 0 12 2.2Zm0 17.7a8 8 0 0 1-4.1-1.1l-.3-.2-2.9.8.8-2.8-.2-.3A8 8 0 1 1 12 19.9Zm4.4-6c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8 1c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.1 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5a.9.9 0 0 0-.7.3 2.8 2.8 0 0 0-.9 2.1 5 5 0 0 0 1 2.6 11.2 11.2 0 0 0 4.3 3.8c1.6.7 2.2.7 3 .6.5-.1 1.4-.6 1.6-1.1.2-.6.2-1 .1-1.1l-.5-.2Z"/></svg><span>WhatsApp</span></a>
<a class="gw-actionbar__item gw-actionbar__item--primary" href="/hire-a-car/"><span>Book a car</span><svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M5 12h14m-5-5 5 5-5 5"/></svg></a>
</nav>`;

const FIXES = require('../gowheels-refine/fixes.json').replace;
const WA_BAD = /(wa\.me\/|phone=|&quot;phone&quot;:&quot;|"phone":")\+?2540(\d{9})/g;

function transform(html) {
  // 1. Keep visitors inside the preview when they click a link.
  html = html.replace(
    /(<a\b[^>]*?\shref=)(["'])https?:\/\/(?:www\.)?gowheels\.co\.ke(\/[^"']*)?\2/gi,
    (_, pre, q, p) => `${pre}${q}${p || '/'}${q}`
  );
  // 2. WhatsApp: "2540793…" is not a valid number; "254793…" is.
  html = html.replace(WA_BAD, '$1254$2');
  // 2b. Same exact-text corrections the plugin applies.
  for (const [from, to] of Object.entries(FIXES)) html = html.split(from).join(to);
  // 3. Drop Elementor's 18-weight Poppins/Inter requests; the refine font request replaces them.
  html = html.replace(/<link[^>]+id=['"]elementor-gf-(?:poppins|inter)-css['"][^>]*>/gi, '');
  // 4. Styling, fonts, noindex.
  const head =
    '<meta name="robots" content="noindex, nofollow">' +
    '<link rel="preconnect" href="https://fonts.googleapis.com">' +
    '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>' +
    `<link rel="stylesheet" href="${FONTS}">` +
    '<link rel="stylesheet" href="/gowheels-refine.css">';
  html = /<\/head>/i.test(html) ? html.replace(/<\/head>/i, head + '</head>') : head + html;
  // 5. Body class the stylesheet is scoped to.
  html = html.replace(/<body([^>]*?)\sclass=(["'])/i, '<body$1 class=$2gw-refine ');
  if (!/gw-refine/.test(html)) html = html.replace(/<body/i, '<body class="gw-refine"');
  // 6. Mobile action bar and behaviour script.
  const tail = ACTION_BAR + '<script src="/gowheels-refine.js" defer></script>';
  return /<\/body>/i.test(html) ? html.replace(/<\/body>/i, tail + '</body>') : html + tail;
}

module.exports = async (req, res) => {
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.statusCode = 405;
      res.setHeader('Allow', 'GET, HEAD');
      return res.end('This preview is read-only. Use the live site to submit forms.');
    }
    const incoming = new URL(req.url, 'http://preview.local');
    // The rewrite passes the original path as ?path=. If that is ever missing,
    // fall back to the request path itself.
    const rawPath = incoming.searchParams.has('path')
      ? incoming.searchParams.get('path')
      : incoming.pathname;
    incoming.searchParams.delete('path');
    const qs = incoming.searchParams.toString();
    const target = `${ORIGIN}/${rawPath.replace(/^\/+/, '')}${qs ? '?' + qs : ''}`;

    const upstream = await fetch(target, {
      redirect: 'manual',
      headers: {
        'user-agent': 'Mozilla/5.0 (compatible; GoWheelsPreview/1.0)',
        accept: req.headers.accept || '*/*',
        'accept-language': req.headers['accept-language'] || 'en',
      },
    });

    res.setHeader('X-Robots-Tag', 'noindex, nofollow');

    if (upstream.status >= 300 && upstream.status < 400 && upstream.headers.get('location')) {
      res.statusCode = upstream.status;
      res.setHeader('Location', upstream.headers.get('location').replace(/^https?:\/\/(?:www\.)?gowheels\.co\.ke/i, '') || '/');
      return res.end();
    }

    const type = upstream.headers.get('content-type') || 'application/octet-stream';
    res.statusCode = upstream.status;
    res.setHeader('Content-Type', type);
    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=600');

    if (/text\/html/i.test(type)) {
      const html = transform(await upstream.text());
      return res.end(req.method === 'HEAD' ? undefined : html);
    }
    const buf = Buffer.from(await upstream.arrayBuffer());
    return res.end(req.method === 'HEAD' ? undefined : buf);
  } catch (err) {
    res.statusCode = 502;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end('Preview could not reach the live site. Please try again in a moment.');
  }
};

module.exports.transform = transform;
