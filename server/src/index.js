import "dotenv/config";
import crypto from "node:crypto";
import express from "express";
import cors from "cors";
import { SECTION_TYPES, LANDING_TYPES, SECTION_FIELDS } from "./brand/sections.js";
import { getCatalog } from "./catalog.js";
import { generateLanding, regenerateSection } from "./services/claude.js";
import { fetchReference } from "./services/reference.js";
import { startGeneration, getTask, ASPECTS } from "./services/magnific.js";
import { listImages, getImageBytes, createGoogleDoc } from "./services/drive.js";
import { landingToHtml } from "./copydoc.js";

const app = express();
// Плагін Figma шле запити з origin "null" — CORS відкритий, доступ захищає командний токен.
app.use(cors());
app.use(express.json({ limit: "2mb" }));

const TEAM_TOKEN = process.env.TEAM_TOKEN;

function safeEqual(a, b) {
  const ab = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
}

app.get("/health", (_req, res) => res.json({ ok: true }));

// Усі /api/* — лише з командним токеном (заголовок x-perla-token або ?token= для <img>).
app.use("/api", (req, res, next) => {
  if (!TEAM_TOKEN) return res.status(503).json({ error: "TEAM_TOKEN не налаштований на сервері" });
  const token = req.get("x-perla-token") || req.query.token;
  if (!token || !safeEqual(token, TEAM_TOKEN)) return res.status(401).json({ error: "Невірний токен команди" });
  next();
});

const wrap = (fn) => (req, res) =>
  fn(req, res).catch((err) => {
    console.error(err);
    res.status(err.status && err.status < 600 ? err.status : 500).json({ error: err.message || "Помилка сервера" });
  });

// Конфіг для плагіна: секції, типи лендингів, продукти, аспекти зображень, які інтеграції ввімкнені.
app.get("/api/config", wrap(async (_req, res) => {
  const catalog = getCatalog();
  res.json({
    sectionTypes: SECTION_TYPES,
    landingTypes: LANDING_TYPES,
    sectionFields: SECTION_FIELDS,
    products: catalog.products.map(({ id, name, category, facts }) => ({ id, name, category, hasFacts: facts.length > 0 })),
    sharedFolders: catalog.sharedFolders.map(({ id, name }) => ({ id, name })),
    aspects: ASPECTS,
    integrations: {
      claude: Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN),
      magnific: Boolean(process.env.MAGNIFIC_API_KEY),
      drive: Boolean(process.env.GOOGLE_SERVICE_ACCOUNT_JSON),
      gdocFolder: Boolean(process.env.GDOC_FOLDER_ID),
    },
  });
}));

// --- Копірайт -------------------------------------------------------------

app.post("/api/copy/generate", wrap(async (req, res) => {
  const { brief, referenceText } = req.body;
  if (!brief?.sections?.length) return res.status(400).json({ error: "У брифі немає секцій" });

  let reference = referenceText || "";
  const warnings = [];
  if (brief.referenceUrl && !/figma\.com/.test(brief.referenceUrl)) {
    try {
      reference = [reference, await fetchReference(brief.referenceUrl)].filter(Boolean).join("\n\n");
    } catch (e) {
      warnings.push(`Референс не вдалося прочитати: ${e.message}. Генерую без нього.`);
    }
  }
  if (brief.referenceNotes) reference = [reference, `Що взяти з референсу: ${brief.referenceNotes}`].filter(Boolean).join("\n\n");

  const landing = await generateLanding(brief, reference);
  res.json({ landing, warnings });
}));

app.post("/api/copy/section", wrap(async (req, res) => {
  const { brief, landing, index, instruction } = req.body;
  if (!landing?.sections?.[index]) return res.status(400).json({ error: "Секцію не знайдено" });
  const section = await regenerateSection({ brief, landing, index, instruction });
  res.json({ section });
}));

app.post("/api/copy/gdoc", wrap(async (req, res) => {
  const { landing, brief, figmaUrl, folderId } = req.body;
  const doc = await createGoogleDoc({
    title: `Копірайт — ${landing.name} (legal review)`,
    html: landingToHtml({ landing, brief, figmaUrl }),
    folderId,
  });
  res.json(doc);
}));

// --- Бібліотека зображень (Google Drive) ---------------------------------

app.get("/api/library", wrap(async (req, res) => {
  const { product, folder } = req.query;
  const catalog = getCatalog();
  const source = product
    ? catalog.products.find((p) => p.id === product)
    : catalog.sharedFolders.find((f) => f.id === folder);
  if (!source) return res.status(404).json({ error: "Продукт або папку не знайдено в каталозі" });
  const images = await listImages(source.driveFolderId);
  res.json({ source: source.name, images });
}));

// Байти зображення з Drive; ?size=400 — прев’ю, ?size=2400 — для вставки в макет.
// fileId має належати папкам каталогу — інакше 404 (не віддаємо довільні файли з Drive).
const knownDriveIds = async (fileId) => {
  const catalog = getCatalog();
  const folders = [...catalog.products, ...catalog.sharedFolders].map((x) => x.driveFolderId);
  for (const folderId of folders) {
    const images = await listImages(folderId).catch(() => []);
    if (images.some((img) => img.id === fileId)) return true;
  }
  return false;
};

app.get("/api/library/image/:fileId", wrap(async (req, res) => {
  const { fileId } = req.params;
  if (!(await knownDriveIds(fileId))) return res.status(404).json({ error: "Файл не з бібліотеки" });
  const { contentType, buffer } = await getImageBytes(fileId, req.query.size);
  res.set("content-type", contentType).set("cache-control", "private, max-age=3600").send(buffer);
}));

// --- AI-зображення (Magnific) --------------------------------------------

const generatedUrls = new Set(); // проксі віддає тільки ті URL, які повернув Magnific

app.post("/api/images/generate", wrap(async (req, res) => {
  const { prompt, aspect, applyBrandStyle } = req.body;
  res.json(await startGeneration({ prompt, aspect, applyBrandStyle: applyBrandStyle !== false }));
}));

app.get("/api/images/task/:taskId", wrap(async (req, res) => {
  const task = await getTask(req.params.taskId);
  task.images.forEach((u) => generatedUrls.add(u));
  res.json(task);
}));

app.get("/api/images/proxy", wrap(async (req, res) => {
  const url = String(req.query.url || "");
  if (!generatedUrls.has(url)) return res.status(404).json({ error: "Невідоме зображення" });
  const upstream = await fetch(url, { signal: AbortSignal.timeout(60000) });
  if (!upstream.ok) return res.status(502).json({ error: `Зображення недоступне (${upstream.status})` });
  res.set("content-type", upstream.headers.get("content-type") || "image/png");
  res.send(Buffer.from(await upstream.arrayBuffer()));
}));

const port = Number(process.env.PORT || 8787);
app.listen(port, () => console.log(`Perla Landing Builder API: http://localhost:${port}`));
