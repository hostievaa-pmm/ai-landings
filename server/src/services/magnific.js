// Magnific API (api.magnific.com): генерація зображень моделлю Mystic.
// POST /v1/ai/mystic -> { data: { task_id, status } }, GET /v1/ai/mystic/{task_id} -> { data: { status, generated: [url] } }
const BASE = process.env.MAGNIFIC_API_BASE || "https://api.magnific.com";
const GENERATE_PATH = process.env.MAGNIFIC_GENERATE_PATH || "/v1/ai/mystic";

export const ASPECTS = ["square_1_1", "widescreen_16_9", "classic_4_3", "traditional_3_4", "social_story_9_16", "portrait_2_3", "horizontal_2_1"];

const PERLA_STYLE =
  "Premium Scandinavian wellness aesthetic for the supplement brand Perla Helsa: soft natural daylight, clean surfaces, " +
  "airy composition with generous negative space for text, calm palette of deep navy, pearl white and soft pastels, " +
  "subtle pearls and sea shells as accents, photorealistic, high detail. No text, no logos, no watermarks.";

function headers() {
  const key = process.env.MAGNIFIC_API_KEY;
  if (!key) throw Object.assign(new Error("MAGNIFIC_API_KEY не налаштований на сервері"), { status: 503 });
  return { "content-type": "application/json", "x-magnific-api-key": key };
}

async function parse(res) {
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = body.message || body.error || JSON.stringify(body).slice(0, 300);
    throw Object.assign(new Error(`Magnific: ${msg}`), { status: res.status });
  }
  return body.data || body;
}

export async function startGeneration({ prompt, aspect = "widescreen_16_9", applyBrandStyle = true }) {
  if (!prompt) throw Object.assign(new Error("Порожній prompt"), { status: 400 });
  const res = await fetch(`${BASE}${GENERATE_PATH}`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({
      prompt: applyBrandStyle ? `${prompt}\n\n${PERLA_STYLE}` : prompt,
      aspect_ratio: ASPECTS.includes(aspect) ? aspect : "widescreen_16_9",
    }),
  });
  const data = await parse(res);
  return { taskId: data.task_id, status: data.status };
}

export async function getTask(taskId) {
  const res = await fetch(`${BASE}${GENERATE_PATH}/${encodeURIComponent(taskId)}`, { headers: headers() });
  const data = await parse(res);
  return { taskId, status: data.status, images: data.generated || [] };
}
