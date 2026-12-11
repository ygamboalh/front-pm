/* global process */

const STORE_URL = (
  process.env.STORE_PUBLIC_URL || 'https://pm-niquero.vercel.app'
).replace(/\/+$/, '');

const API_URL = (
  process.env.STOREFRONT_API_URL ||
  'https://pm-backend-strapi-production.up.railway.app'
).replace(/\/+$/, '');

const FALLBACK_IMAGE =
  process.env.STORE_OG_IMAGE ||
  'https://pm-backend-strapi-production.up.railway.app/uploads/og_image_4585d28e96.png';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function absoluteImage(image) {
  if (!image) return FALLBACK_IMAGE;
  if (/^https?:\/\//i.test(image)) return image;
  return `${API_URL}${image.startsWith('/') ? '' : '/'}${image}`;
}

async function fetchShareData(code) {
  try {
    const response = await fetch(
      `${API_URL}/api/storefront/share/${encodeURIComponent(code)}`,
      { headers: { Accept: 'application/json' } },
    );

    if (!response.ok) return null;

    const payload = await response.json();
    return payload?.data ?? null;
  } catch {
    return null;
  }
}

function renderPage({ available, title, description, image, shareUrl, target }) {
  const safeTitle = escapeHtml(title);
  const safeDescription = escapeHtml(description);
  const safeImage = escapeHtml(image);
  const safeShareUrl = escapeHtml(shareUrl);
  const safeTarget = escapeHtml(target);

  return `<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${safeTitle} · Primera Mano Niquero</title>
    <meta name="description" content="${safeDescription}" />

    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Primera Mano Niquero" />
    <meta property="og:title" content="${safeTitle}" />
    <meta property="og:description" content="${safeDescription}" />
    <meta property="og:image" content="${safeImage}" />
    <meta property="og:image:secure_url" content="${safeImage}" />
    <meta property="og:url" content="${safeShareUrl}" />
    <meta property="og:locale" content="es_ES" />

    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${safeTitle}" />
    <meta name="twitter:description" content="${safeDescription}" />
    <meta name="twitter:image" content="${safeImage}" />

    ${
      available
        ? `<script>window.location.replace(${JSON.stringify(target)});</script>`
        : '<meta name="robots" content="noindex" />'
    }
    <style>
      * { box-sizing: border-box; }
      body { margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 24px; background: #f6f4ef; color: #1f2937; font-family: system-ui, -apple-system, Segoe UI, sans-serif; }
      main { width: 100%; max-width: 420px; overflow: hidden; border-radius: 24px; background: #fff; border: 1px solid #e5e1d8; box-shadow: 0 20px 40px -30px rgba(15, 23, 42, .45); }
      .image { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; background: #efece4; display: block; }
      .content { padding: 20px; }
      .eyebrow { margin: 0; font-size: 11px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: #8a8271; }
      h1 { margin: 6px 0 0; font-size: 20px; line-height: 1.3; }
      p { margin: 8px 0 0; font-size: 14px; color: #5b6472; }
      a.button { display: flex; align-items: center; justify-content: center; height: 44px; margin-top: 18px; border-radius: 12px; background: #1d4ed8; color: #fff; font-size: 14px; font-weight: 600; text-decoration: none; }
    </style>
  </head>
  <body>
    <main>
      <img class="image" src="${safeImage}" alt="${safeTitle}" />
      <div class="content">
        <p class="eyebrow">Primera Mano Niquero</p>
        <h1>${safeTitle}</h1>
        <p>${safeDescription}</p>
        <a class="button" href="${safeTarget}">
          ${available ? 'Abrir en la tienda' : 'Ver otros productos'}
        </a>
      </div>
    </main>
  </body>
</html>`;
}

export default async function handler(req, res) {
  const rawCode = Array.isArray(req.query.code) ? req.query.code[0] : req.query.code;
  const code = String(rawCode || '').trim().toLowerCase();
  const data = code ? await fetchShareData(code) : null;

  const available = Boolean(data?.available);
  const title = data?.title || 'Producto no disponible';
  const description =
    data?.description ||
    'Este producto ya no está disponible. Mira el catálogo actualizado en Primera Mano.';
  const image = absoluteImage(data?.image);
  const shareUrl = `${STORE_URL}/p/${encodeURIComponent(code)}`;
  const target = data?.storePath
    ? `${STORE_URL}${data.storePath}`
    : `${STORE_URL}/tienda-online`;

  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader(
    'Cache-Control',
    'public, s-maxage=300, stale-while-revalidate=86400',
  );
  res.end(
    renderPage({ available, title, description, image, shareUrl, target }),
  );
}
