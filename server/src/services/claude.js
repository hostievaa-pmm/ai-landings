import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Anthropic from "@anthropic-ai/sdk";
import { SECTION_TYPES, LANDING_TYPES } from "../brand/sections.js";
import { getProducts } from "../catalog.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const TOV_PATH = path.join(here, "../brand/tone-of-voice.md");

const MODEL = process.env.CLAUDE_MODEL || "claude-opus-5-5";
const EFFORT = process.env.CLAUDE_EFFORT || "high";

const client = new Anthropic();

const ITEM_SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string" },
    text: { type: "string" },
    meta: { type: "string" },
  },
  required: ["title", "text", "meta"],
  additionalProperties: false,
};

const SECTION_SCHEMA = {
  type: "object",
  properties: {
    type: { type: "string", enum: Object.keys(SECTION_TYPES) },
    badge: { type: "string" },
    title: { type: "string" },
    subtitle: { type: "string" },
    body: { type: "string" },
    bullets: { type: "array", items: { type: "string" } },
    items: { type: "array", items: ITEM_SCHEMA },
    cta: { type: "string" },
    price: { type: "string" },
    old_price: { type: "string" },
    discount: { type: "string" },
    note: { type: "string" },
    image_prompt: { type: "string" },
  },
  required: ["type", "badge", "title", "subtitle", "body", "bullets", "items", "cta", "price", "old_price", "discount", "note", "image_prompt"],
  additionalProperties: false,
};

const LANDING_SCHEMA = {
  type: "object",
  properties: {
    name: { type: "string" },
    seo_title: { type: "string" },
    meta_description: { type: "string" },
    sections: { type: "array", items: SECTION_SCHEMA },
    open_questions: { type: "array", items: { type: "string" } },
  },
  required: ["name", "seo_title", "meta_description", "sections", "open_questions"],
  additionalProperties: false,
};

// Стабільна частина системного промпту (кешується між запитами).
function systemPrompt() {
  const tov = fs.readFileSync(TOV_PATH, "utf8");
  const sectionGuide = Object.entries(SECTION_TYPES)
    .map(([key, s]) => `- ${key} (${s.label}): ${s.guide}${s.image ? ` image_prompt — англійською, сцена для AI-генерації: ${s.image.hint}.` : " image_prompt — порожній рядок."}`)
    .join("\n");

  return `Ти — старша копірайтерка бренду Perla Helsa, пишеш тексти для лендингів, які дизайнерка одразу верстає у Figma в дизайн-системі бренду.

${tov}

## Поля секцій

Кожна секція має однаковий набір полів. Поле, яке секції не потрібне, — порожній рядок або порожній масив.
${sectionGuide}

## image_prompt (для генерації зображень у Magnific)

Пиши англійською, 1–3 речення: сюжет, світло, кольори, композиція. Візуальний стиль Perla Helsa: преміальна
скандинавська естетика, м’яке природне світло, чисті поверхні, пастельні та глибокі сині відтінки, перли й морські мушлі
як акценти, багато повітря для тексту. Не проси згенерувати упаковку з написами — упаковку дизайнерка ставить з
бібліотеки фото; на AI-зображенні лиши вільне місце для packshot. Без тексту, логотипів і водяних знаків на зображенні.

## Як працювати з брифом

- Використовуй лише факти з брифу і з карток продуктів. Чого немає — плейсхолдер у [квадратних дужках].
- Референс — для структури, кута подачі й ритму. Не копіюй його тексти.
- Секції повертай рівно в тому порядку і з тими типами, що задані у брифі.
- У open_questions перелічи, що треба уточнити в команди або legal (плейсхолдери, сумнівні твердження).`;
}

function productContext(productIds) {
  const products = getProducts().filter((p) => productIds.includes(p.id));
  if (!products.length) return "Продукти не вибрані.";
  return products
    .map((p) => `### ${p.name}\n${p.facts.length ? p.facts.map((f) => `- ${f}`).join("\n") : "- (перевірених фактів у каталозі немає — усі дозування, склад і бенефіти став плейсхолдерами)"}`)
    .join("\n\n");
}

function briefToText(brief, reference) {
  const landingType = LANDING_TYPES[brief.landingType];
  const lines = [
    `# Бриф лендингу`,
    `Тип: ${landingType ? landingType.label : brief.landingType}`,
    `Тема / інфопривід: ${brief.topic || "—"}`,
    `Назва набору / оффера: ${brief.offerName || "—"}`,
    `Аудиторія: ${brief.audience || "—"}`,
    `Мова: ${brief.language || "uk"}`,
    `Ціна: ${brief.price || "—"} · Стара ціна: ${brief.oldPrice || "—"} · Знижка/промо: ${brief.discount || "—"}`,
    `Ключові меседжі: ${brief.keyMessages || "—"}`,
    `Побажання по контенту: ${brief.contentWishes || "—"}`,
    `Чого уникати: ${brief.avoid || "—"}`,
    ``,
    `## Продукти`,
    productContext(brief.products || []),
    ``,
    `## Секції (саме в такому порядку)`,
    (brief.sections || []).map((s, i) => `${i + 1}. ${s}`).join("\n"),
  ];
  if (reference) {
    lines.push("", "## Референс (лише структура і подача, не копіювати текст)", reference);
  }
  return lines.join("\n");
}

async function callStructured({ userText, schema, maxTokens = 32000 }) {
  const stream = client.beta.messages.stream({
    model: MODEL,
    max_tokens: maxTokens,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    thinking: { type: "adaptive" },
    output_config: { effort: EFFORT, format: { type: "json_schema", schema } },
    system: [{ type: "text", text: systemPrompt(), cache_control: { type: "ephemeral" } }],
    messages: [{ role: "user", content: userText }],
  });
  const message = await stream.finalMessage();

  if (message.stop_reason === "refusal") {
    throw Object.assign(new Error("Модель відмовилась генерувати цей текст. Переформулюйте бриф."), { status: 422 });
  }
  if (message.stop_reason === "max_tokens") {
    throw Object.assign(new Error("Відповідь обрізана (max_tokens). Зменшіть кількість секцій."), { status: 422 });
  }
  const text = message.content.filter((b) => b.type === "text").map((b) => b.text).join("");
  return JSON.parse(text);
}

export async function generateLanding(brief, reference) {
  const landing = await callStructured({
    userText: `${briefToText(brief, reference)}\n\nЗгенеруй повний копірайт лендингу.`,
    schema: LANDING_SCHEMA,
  });
  return landing;
}

export async function regenerateSection({ brief, landing, index, instruction }) {
  const current = landing.sections[index];
  const context = landing.sections
    .map((s, i) => `${i === index ? ">>> " : ""}${i + 1}. [${s.type}] ${s.title}`)
    .join("\n");
  return callStructured({
    userText: `${briefToText(brief)}

## Поточний лендинг (секції)
${context}

## Секція для переписування (№${index + 1})
${JSON.stringify(current, null, 2)}

## Що змінити
${instruction || "Запропонуй сильніший варіант цієї секції, зберігаючи тип і факти."}

Поверни тільки цю секцію з тим самим type.`,
    schema: SECTION_SCHEMA,
    maxTokens: 16000,
  });
}
