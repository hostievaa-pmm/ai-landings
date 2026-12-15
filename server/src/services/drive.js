import { google } from "googleapis";
import { Readable } from "node:stream";

// Доступ до Google Drive через сервісний акаунт (GOOGLE_SERVICE_ACCOUNT_JSON — вміст JSON-ключа).
// Сервісному акаунту треба дати доступ «Читач» до спільного диска з «PHOTO & VIDEO & 3D»
// і «Редактор» до папки, куди складати копірайт для legal (GDOC_FOLDER_ID).
let driveClient;
let authClient;

function getAuth() {
  if (authClient) return authClient;
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (!raw) throw Object.assign(new Error("GOOGLE_SERVICE_ACCOUNT_JSON не налаштований на сервері"), { status: 503 });
  const credentials = JSON.parse(raw);
  authClient = new google.auth.GoogleAuth({
    credentials,
    scopes: ["https://www.googleapis.com/auth/drive"],
  });
  return authClient;
}

function drive() {
  if (!driveClient) driveClient = google.drive({ version: "v3", auth: getAuth() });
  return driveClient;
}

const FOLDER = "application/vnd.google-apps.folder";
const cache = new Map(); // folderId -> { at, files }
const CACHE_MS = 10 * 60 * 1000;

async function listChildren(folderId) {
  const files = [];
  let pageToken;
  do {
    const { data } = await drive().files.list({
      q: `'${folderId}' in parents and trashed = false and (mimeType = '${FOLDER}' or mimeType contains 'image/')`,
      fields: "nextPageToken, files(id, name, mimeType, thumbnailLink, imageMediaMetadata(width,height), modifiedTime)",
      pageSize: 200,
      pageToken,
      supportsAllDrives: true,
      includeItemsFromAllDrives: true,
      orderBy: "folder,name",
    });
    files.push(...data.files);
    pageToken = data.nextPageToken;
  } while (pageToken);
  return files;
}

// Рекурсивно збирає зображення з папки продукту (до depth рівнів вкладеності).
export async function listImages(folderId, depth = 3) {
  const hit = cache.get(folderId);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.files;

  const result = [];
  async function walk(id, pathParts, level) {
    const children = await listChildren(id);
    for (const f of children) {
      if (f.mimeType === FOLDER) {
        if (level < depth && !/NON-ACTUAL|⛔/i.test(f.name)) await walk(f.id, [...pathParts, f.name], level + 1);
      } else {
        result.push({
          id: f.id,
          name: f.name,
          folder: pathParts.join(" / "),
          width: f.imageMediaMetadata?.width,
          height: f.imageMediaMetadata?.height,
          modifiedTime: f.modifiedTime,
        });
      }
    }
  }
  await walk(folderId, [], 1);
  cache.set(folderId, { at: Date.now(), files: result });
  return result;
}

// Повертає байти зображення. size — довша сторона (thumbnail Google до ~2400px), без size — оригінал.
export async function getImageBytes(fileId, size) {
  if (size) {
    const { data } = await drive().files.get({ fileId, fields: "thumbnailLink, mimeType", supportsAllDrives: true });
    if (data.thumbnailLink) {
      const url = data.thumbnailLink.replace(/=s\d+$/, `=s${Math.min(Number(size) || 400, 2400)}`);
      const token = await getAuth().getAccessToken();
      const res = await fetch(url, { headers: { authorization: `Bearer ${token}` } });
      if (res.ok) return { contentType: res.headers.get("content-type") || "image/jpeg", buffer: Buffer.from(await res.arrayBuffer()) };
    }
  }
  const res = await drive().files.get({ fileId, alt: "media", supportsAllDrives: true }, { responseType: "arraybuffer" });
  return { contentType: res.headers["content-type"] || "image/jpeg", buffer: Buffer.from(res.data) };
}

// Створює Google Doc з HTML (конвертація Drive) — копірайт для legal/copy review.
export async function createGoogleDoc({ title, html, folderId }) {
  const parent = folderId || process.env.GDOC_FOLDER_ID;
  if (!parent) throw Object.assign(new Error("Не вказана папка для Google Doc (GDOC_FOLDER_ID)"), { status: 400 });
  const { data } = await drive().files.create({
    requestBody: { name: title, mimeType: "application/vnd.google-apps.document", parents: [parent] },
    media: { mimeType: "text/html", body: Readable.from([html]) },
    fields: "id, webViewLink",
    supportsAllDrives: true,
  });
  return { id: data.id, url: data.webViewLink };
}
