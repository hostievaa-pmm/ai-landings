import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const CATALOG_PATH = path.join(here, "brand/products.json");

// Читаємо при кожному запиті: правки в products.json підхоплюються без перезапуску.
export function getCatalog() {
  return JSON.parse(fs.readFileSync(CATALOG_PATH, "utf8"));
}

export function getProducts() {
  return getCatalog().products;
}
