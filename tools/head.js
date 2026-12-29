// The <head> of each page, written from src/story.js so that a copy of this
// site never carries someone else's name in its title or its link preview.
import { me, meta, start, shops, skills } from "../src/story.js";

const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const url = `https://${me.site}`;

export function head(page, card) {
  const facts = page.includes("facts");
  const title = facts ? `${me.name}: just the facts` : meta.title;
  const about = facts ? `${start.job}. Experience, projects, research, skills and contact on one plain page.` : meta.description;
  const here = facts ? `${url}/facts` : `${url}/`;
  const person = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: me.name,
    jobTitle: me.role,
    worksFor: { "@type": "Organization", name: me.company },
    address: { "@type": "PostalAddress", addressLocality: me.city },
    email: `mailto:${me.email}`,
    url: `${url}/`,
    sameAs: me.links.map(([, link]) => link),
    knowsAbout: skills.flatMap(([, list]) => list.split(", ")).slice(0, 24),
    subjectOf: shops.map((s) => ({ "@type": "CreativeWork", name: s.title, description: s.line })),
  };
  return `<title>${esc(title)}</title>
    <meta name="description" content="${esc(about)}" />
    <meta name="author" content="${esc(me.name)}" />
    <link rel="canonical" href="${here}" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="${here}" />
    <meta property="og:site_name" content="${esc(me.name)}" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(about)}" />
    <meta property="og:image" content="${url}/og.jpg?v=${card}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${esc(meta.card)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${esc(title)}" />
    <meta name="twitter:description" content="${esc(about)}" />
    <meta name="twitter:image" content="${url}/og.jpg?v=${card}" />
    <script type="application/ld+json">${JSON.stringify(person).replace(/</g, "\\u003c")}</script>`;
}

/** robots.txt and sitemap.xml */
export function crawlers() {
  const today = new Date().toISOString().slice(0, 10);
  const pages = [`${url}/`, `${url}/facts`].map((loc) => `  <url><loc>${loc}</loc><lastmod>${today}</lastmod></url>`).join("\n");
  return {
    "robots.txt": `User-agent: *\nAllow: /\n\nSitemap: ${url}/sitemap.xml\n`,
    "sitemap.xml": `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages}\n</urlset>\n`,
  };
}
