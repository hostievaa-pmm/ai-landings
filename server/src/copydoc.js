import { SECTION_TYPES } from "./brand/sections.js";

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const FIELD_LABELS = {
  badge: "Бейдж",
  title: "Заголовок",
  subtitle: "Підзаголовок",
  body: "Текст",
  cta: "CTA",
  price: "Ціна",
  old_price: "Стара ціна",
  discount: "Плашка зі знижкою",
  note: "Підпис / дисклеймер",
};

// HTML у форматі ваших документів «Копірайт лендингу для legal та copy review»:
// блоки зверху вниз, поля «Елемент: текст», колонка для правок.
export function landingToHtml({ landing, brief, figmaUrl }) {
  const parts = [
    `<h1>Perla Helsa — ${esc(landing.name)}</h1>`,
    `<p>Копірайт лендингу для legal та copy review.${figmaUrl ? ` Макет: <a href="${esc(figmaUrl)}">${esc(figmaUrl)}</a>` : ""}</p>`,
    `<p><b>SEO title:</b> ${esc(landing.seo_title)}<br><b>Meta description:</b> ${esc(landing.meta_description)}</p>`,
  ];

  landing.sections.forEach((s, i) => {
    const label = SECTION_TYPES[s.type]?.label || s.type;
    parts.push(`<h2>${i + 1}. ${esc(label)}</h2>`);
    const rows = [];
    for (const [key, name] of Object.entries(FIELD_LABELS)) {
      if (s[key]) rows.push([name, s[key]]);
    }
    (s.bullets || []).forEach((b, j) => rows.push([`Буліт ${j + 1}`, b]));
    (s.items || []).forEach((it, j) => {
      rows.push([`Картка ${j + 1}`, [it.title, it.text, it.meta].filter(Boolean).join(" — ")]);
    });
    if (rows.length) {
      parts.push(
        `<table border="1" cellpadding="6" style="border-collapse:collapse;width:100%"><tr><th>Елемент</th><th>Текст</th><th>Правка</th></tr>` +
          rows.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td><td></td></tr>`).join("") +
          `</table>`
      );
    }
  });

  if (landing.open_questions?.length) {
    parts.push(`<h2>Що уточнити</h2><ul>${landing.open_questions.map((q) => `<li>${esc(q)}</li>`).join("")}</ul>`);
  }
  if (brief) {
    parts.push(`<h2>Бриф</h2><pre>${esc(JSON.stringify(brief, null, 2))}</pre>`);
  }
  return `<html><head><meta charset="utf-8"></head><body>${parts.join("\n")}</body></html>`;
}
