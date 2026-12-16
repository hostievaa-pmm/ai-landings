import * as cheerio from "cheerio";

const MAX_CHARS = 12000;

// Витягує структуру сторінки-референсу: заголовки, кнопки, ключові абзаци — у порядку появи.
export async function fetchReference(url) {
  const res = await fetch(url, {
    headers: { "user-agent": "Mozilla/5.0 (compatible; PerlaLandingBuilder/1.0)" },
    redirect: "follow",
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`Референс недоступний (${res.status})`);
  const html = await res.text();
  const $ = cheerio.load(html);
  $("script, style, noscript, svg, iframe").remove();

  const out = [];
  const title = $("title").first().text().trim();
  if (title) out.push(`TITLE: ${title}`);

  $("h1, h2, h3, h4, p, li, button, a.btn, a[class*='button'], [class*='cta']").each((_, el) => {
    const tag = el.tagName.toLowerCase();
    const text = $(el).text().replace(/\s+/g, " ").trim();
    if (!text || text.length < 3) return;
    if (tag === "p" && text.length < 25) return;
    const label = /^h[1-4]$/.test(tag) ? tag.toUpperCase() : tag === "li" ? "•" : tag === "p" ? "P" : "CTA";
    out.push(`${label}: ${text.slice(0, 300)}`);
  });

  const deduped = out.filter((line, i) => out.indexOf(line) === i);
  return deduped.join("\n").slice(0, MAX_CHARS);
}
