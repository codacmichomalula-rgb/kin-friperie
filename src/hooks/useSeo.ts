export type SeoOptions = {
  title?: string;
  description?: string;
  image?: string;
  url?: string;
  type?: string;
  noIndex?: boolean;
};

const SITE = 'KIN FRIPERIE';
const BASE = 'https://endearing-buttercream-7c5914.netlify.app';
const DEFAULT_DESC =
  'KIN FRIPERIE - la boutique en ligne de friperie a Kinshasa. Decouvrez des pieces uniques, commandez et faites-vous livrer.';
const DEFAULT_IMAGE = `${BASE}/assets/og-image.png`;

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel: string, href: string) {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function applySeo(options: SeoOptions) {
  const title = options.title ? `${options.title} | ${SITE}` : `${SITE} - Friperie en ligne a Kinshasa`;
  const description = options.description || DEFAULT_DESC;
  const image = options.image || DEFAULT_IMAGE;
  const url = options.url || `${BASE}${window.location.pathname}`;
  const type = options.type || 'website';

  document.title = title;
  upsertMeta('name', 'description', description);
  upsertMeta('name', 'robots', options.noIndex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large');
  upsertLink('canonical', url);

  upsertMeta('property', 'og:type', type);
  upsertMeta('property', 'og:site_name', SITE);
  upsertMeta('property', 'og:title', title);
  upsertMeta('property', 'og:description', description);
  upsertMeta('property', 'og:url', url);
  upsertMeta('property', 'og:image', image);
  upsertMeta('property', 'og:image:secure_url', image);

  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', title);
  upsertMeta('name', 'twitter:description', description);
  upsertMeta('name', 'twitter:image', image);
}

export function setJsonLd(id: string, data: object | null) {
  const existing = document.getElementById(id);
  if (!data) {
    existing?.remove();
    return;
  }
  let el = existing as HTMLScriptElement | null;
  if (!el) {
    el = document.createElement('script');
    el.id = id;
    el.type = 'application/ld+json';
    document.head.appendChild(el);
  }
  el.textContent = JSON.stringify(data);
}
