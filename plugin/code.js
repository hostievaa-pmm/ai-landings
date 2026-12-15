// Perla Landing Builder — Figma plugin (main thread).
// Збирає лендинг з копірайту в дизайн-системі Perla Helsa:
//  1) якщо у файлі є сторінка «🧩 Perla templates» з фреймами tpl/<секція>/<desktop|mobile> — клонує їх і заповнює слоти;
//  2) інакше будує секцію кодом на токенах бібліотеки «Design System» (текстові стилі, змінні, Logo, Button).
// Слоти (імена шарів): #badge #title #subtitle #body #cta #price #old_price #discount #note #image
//                      #bullets (контейнер з одним шаблонним рядком, текст у ньому — #bullet)
//                      #items (контейнер з однією шаблонною карткою: #item-title #item-text #item-meta)

figma.showUI(__html__, { width: 440, height: 760, themeColors: true });

const TEMPLATE_PAGE_NAME = "🧩 Perla templates";

// ---------------------------------------------------------------------------
// Дизайн-система Perla (бібліотека «Design System»). Ключі отримані з бібліотеки.
const DS = {
  styles: {
    "Title/Title-1/Medium": "fd01b962a8d993b18d11b8284b57307a2fe9472a",
    "Title/Title-2/Medium": "29fa7ca94bddb1e00adcdb0f61915702b9dc8187",
    "Heading/H1/Medium": "3ae45c5a18fe5033546a167e8ffa023345752ff0",
    "Heading/H2/Medium": "36683dc865d401fda1d5e70821b622de7119d885",
    "Heading/H3/Medium": "a17f3669664c57874c178da7e820d5df2da82848",
    "Heading/H4/Medium": "5a9caa647b1a19943c198a4155b2b2e9c157888d",
    "Body/Body-1/Regular": "4d3402c225b2a90593aa605f4c70ff1dbf2a329a",
    "Body/Body-2/Regular": "b40e61483bba3eeff8d59073c7462c94ce980b39",
    "Body/Body-3/Regular": "2e8f4f6ffdd27c45a3482a8a06752610c360c485",
    "Label/Label-1/Semi Bold": "3f34913de283906e84fbf4ff63d2fce0d08aeaa9",
    "Label/Label-2/Medium": "9636d9376d45b7a68ff864b0d0df190e6f881745",
    "Label/Label-2/Semi Bold": "95aafd3f1176c7bf3be082d038cec12315d19059",
    "Label/Label-3/Regular": "822b7ddbd1ae21fe5ad1cac67fe96a876344fcbd",
  },
  variables: {
    "Colors/Primary/default": "3c071ff95339e8b96d3b8fbd174047347476d3bd",
    "Colors/Neutral/White": "04a0fca819bf5cda986fdde401a1b7ec4bc7e713",
    "Colors/Neutral/default": "9db24e4b94df8b9d39d0466cbc59cfa7fb815bb4",
    "Color palette ui/Grey/50": "1e740ac006edb500e14740af76be221bc6af6270",
    "Color palette ui/Grey/100": "bcd5a86acaae15ef41b3ea7e89e69c1b5e197750",
    "Color palette ui/Grey/300": "e9ddd80cac25b6c61d8d7a2de85844b2862e8ea7",
    "Color palette ui/Grey/500": "19d3f4ec8c44155865f559471705ee62034a0c73",
    "Color palette ui/Grey/800": "bc8e321ddcf71c6f71b563233e4c42abd84ea56f",
    "Surface/Main Blue": "bf7fe5b0c263829606c07409fb49ff35a3afb3f9",
    "Colors/Success/default": "2201a0f67c1156f819d5cca9c441ba9e4ea7119f",
    "Colors/Error/default": "f301c7458d1da3f1495df2e8b4ed210548906b05",
  },
  components: {
    logo: "4341a64261760db6f9a44c215e5e71774f3f4733",
    logoPL: "860712244d35ef0e725294ed6c36bc0ed710730a",
  },
  componentSets: {
    button: "b386e983ce58294db7a03d018ab855b0a57be4c9", // «Button Main component»
  },
};

// Запасні значення (якщо бібліотека не підключена до файлу) — з файлу «funnels».
const FALLBACK_TEXT = {
  "Title/Title-1/Medium": { size: 52, line: 60, weight: "Medium", ls: -0.8 },
  "Title/Title-2/Medium": { size: 40, line: 48, weight: "Medium", ls: -0.64 },
  "Heading/H1/Medium": { size: 28, line: 32, weight: "Medium", ls: -0.56 },
  "Heading/H2/Medium": { size: 26, line: 30, weight: "Medium", ls: -0.26 },
  "Heading/H3/Medium": { size: 23, line: 28, weight: "Medium", ls: -0.24 },
  "Heading/H4/Medium": { size: 20, line: 24, weight: "Medium", ls: -0.2 },
  "Body/Body-1/Regular": { size: 18, line: 24, weight: "Regular", ls: 0 },
  "Body/Body-2/Regular": { size: 16, line: 22, weight: "Regular", ls: 0 },
  "Body/Body-3/Regular": { size: 14, line: 20, weight: "Regular", ls: 0 },
  "Label/Label-1/Semi Bold": { size: 17, line: 20, weight: "SemiBold", ls: -0.18 },
  "Label/Label-2/Medium": { size: 15, line: 18, weight: "Medium", ls: -0.16 },
  "Label/Label-2/Semi Bold": { size: 15, line: 18, weight: "SemiBold", ls: -0.16 },
  "Label/Label-3/Regular": { size: 13, line: 16, weight: "Regular", ls: -0.14 },
};

const HEX = {
  "Colors/Primary/default": "#1d1d1b",
  "Colors/Neutral/White": "#ffffff",
  "Colors/Neutral/default": "#b0b0b0",
  "Color palette ui/Grey/50": "#f7f7f7",
  "Color palette ui/Grey/100": "#efefef",
  "Color palette ui/Grey/300": "#d4d4d4",
  "Color palette ui/Grey/500": "#8a8a8a",
  "Color palette ui/Grey/800": "#3a3a3a",
  "Surface/Main Blue": "#2b2f6b",
  "Colors/Success/default": "#2e9e5b",
  "Colors/Error/default": "#e5484d",
  "Main/Yellow": "#F4C41B",
  "Giveaway/bg": "#5a0a24",
  "Giveaway/bg-light": "#86143a",
  "Giveaway/accent": "#f5a8c0",
};

// Теми лендингу: ролі -> токени.
const THEMES = {
  light: {
    page: "Colors/Neutral/White", alt: "Color palette ui/Grey/50", card: "Color palette ui/Grey/50",
    text: "Colors/Primary/default", muted: "Color palette ui/Grey/500", line: "Color palette ui/Grey/100",
    btn: "Colors/Primary/default", btnText: "Colors/Neutral/White", accent: "Main/Yellow", cardOpacity: 1,
  },
  navy: {
    page: "Surface/Main Blue", alt: "Surface/Main Blue", card: "Colors/Neutral/White",
    text: "Colors/Neutral/White", muted: "Color palette ui/Grey/300", line: "Colors/Neutral/White",
    btn: "Colors/Neutral/White", btnText: "Colors/Primary/default", accent: "Main/Yellow", cardOpacity: 0.08,
  },
  berry: {
    page: "Giveaway/bg", alt: "Giveaway/bg-light", card: "Colors/Neutral/White",
    text: "Colors/Neutral/White", muted: "Giveaway/accent", line: "Colors/Neutral/White",
    btn: "Colors/Neutral/White", btnText: "Giveaway/bg", accent: "Giveaway/accent", cardOpacity: 0.1,
  },
};

const SIZES = {
  desktop: { width: 1920, content: 1200, padX: 360, padY: 96, gap: 32, cols: 3,
    hero: "Title/Title-1/Medium", h2: "Title/Title-2/Medium", h3: "Heading/H3/Medium", body: "Body/Body-1/Regular",
    small: "Body/Body-3/Regular", label: "Label/Label-2/Medium", cta: "Label/Label-1/Semi Bold", micro: "Label/Label-3/Regular" },
  mobile: { width: 390, content: 350, padX: 20, padY: 56, gap: 20, cols: 1,
    hero: "Heading/H1/Medium", h2: "Heading/H1/Medium", h3: "Heading/H4/Medium", body: "Body/Body-2/Regular",
    small: "Body/Body-3/Regular", label: "Label/Label-2/Medium", cta: "Label/Label-2/Semi Bold", micro: "Label/Label-3/Regular" },
};

// ---------------------------------------------------------------------------
// Ресурси (кешуються на один білд)
const cache = { styles: {}, vars: {}, comps: {}, font: null, report: { styles: 0, variables: 0, components: 0, templates: 0, fallbacks: [] } };

function resetCache() {
  cache.styles = {}; cache.vars = {}; cache.comps = {};
  cache.report = { styles: 0, variables: 0, components: 0, templates: 0, fallbacks: [] };
}

async function baseFont() {
  if (cache.font) return cache.font;
  try {
    await Promise.all(["Regular", "Medium", "SemiBold", "Bold"].map((s) => figma.loadFontAsync({ family: "Onest", style: s })));
    cache.font = "Onest";
  } catch (e) {
    await Promise.all(["Regular", "Medium", "Semi Bold", "Bold"].map((s) => figma.loadFontAsync({ family: "Inter", style: s })));
    cache.font = "Inter";
    cache.report.fallbacks.push("Шрифт Onest недоступний — використано Inter");
  }
  return cache.font;
}

function fontStyle(weight) {
  if (cache.font === "Inter" && weight === "SemiBold") return "Semi Bold";
  return weight;
}

async function getTextStyle(name) {
  if (name in cache.styles) return cache.styles[name];
  let style = null;
  const key = DS.styles[name];
  if (key) {
    try {
      style = await figma.importStyleByKeyAsync(key);
      await figma.loadFontAsync(style.fontName);
      cache.report.styles++;
    } catch (e) {
      style = null;
    }
  }
  cache.styles[name] = style;
  return style;
}

async function getVariable(token) {
  if (token in cache.vars) return cache.vars[token];
  let v = null;
  const key = DS.variables[token];
  if (key) {
    try {
      v = await figma.variables.importVariableByKeyAsync(key);
      cache.report.variables++;
    } catch (e) {
      v = null;
    }
  }
  cache.vars[token] = v;
  return v;
}

function hexToRgb(hex) {
  const h = hex.replace("#", "");
  return { r: parseInt(h.slice(0, 2), 16) / 255, g: parseInt(h.slice(2, 4), 16) / 255, b: parseInt(h.slice(4, 6), 16) / 255 };
}

async function paint(token, opacity) {
  const base = { type: "SOLID", color: hexToRgb(HEX[token] || "#000000"), opacity: opacity == null ? 1 : opacity };
  const v = await getVariable(token);
  return v ? figma.variables.setBoundVariableForPaint(base, "color", v) : base;
}

async function importComponent(key) {
  if (key in cache.comps) return cache.comps[key];
  let c = null;
  try {
    c = await figma.importComponentByKeyAsync(key);
    cache.report.components++;
  } catch (e) {
    c = null;
  }
  cache.comps[key] = c;
  return c;
}

async function importComponentSet(key) {
  if (key in cache.comps) return cache.comps[key];
  let c = null;
  try {
    const set = await figma.importComponentSetByKeyAsync(key);
    c = set.defaultVariant || set.children[0];
    cache.report.components++;
  } catch (e) {
    c = null;
  }
  cache.comps[key] = c;
  return c;
}

// ---------------------------------------------------------------------------
// Примітиви

function frame(name, opts) {
  const o = opts || {};
  const f = figma.createFrame();
  f.name = name;
  f.fills = [];
  f.clipsContent = false;
  if (o.dir) {
    f.layoutMode = o.dir === "row" ? "HORIZONTAL" : "VERTICAL";
    f.primaryAxisSizingMode = "AUTO";
    f.counterAxisSizingMode = "AUTO";
    f.itemSpacing = o.gap || 0;
    const p = o.pad || [0, 0, 0, 0];
    f.paddingTop = p[0]; f.paddingRight = p[1]; f.paddingBottom = p[2]; f.paddingLeft = p[3];
    if (o.align) f.counterAxisAlignItems = o.align;
    if (o.justify) f.primaryAxisAlignItems = o.justify;
    if (o.wrap) { f.layoutWrap = "WRAP"; f.counterAxisSpacing = o.gap || 0; }
  }
  if (o.radius) f.cornerRadius = o.radius;
  return f;
}

// Фіксована ширина, висота — за вмістом (для auto-layout фреймів).
function fixWidth(node, width) {
  node.resize(width, Math.max(node.height, 1));
  node.layoutSizingHorizontal = "FIXED";
  node.layoutSizingVertical = "HUG";
}

function append(parent, child, fill) {
  parent.appendChild(child);
  if (fill && parent.layoutMode && parent.layoutMode !== "NONE") child.layoutSizingHorizontal = "FILL";
  return child;
}

async function text(name, chars, styleName, colorToken, opts) {
  const o = opts || {};
  await baseFont();
  const t = figma.createText();
  t.name = name;
  const style = await getTextStyle(styleName);
  if (style) {
    await t.setTextStyleIdAsync(style.id);
  } else {
    const fb = FALLBACK_TEXT[styleName] || FALLBACK_TEXT["Body/Body-2/Regular"];
    t.fontName = { family: cache.font, style: fontStyle(o.weight || fb.weight) };
    t.fontSize = fb.size;
    t.lineHeight = { value: fb.line, unit: "PIXELS" };
    t.letterSpacing = { value: fb.ls, unit: "PIXELS" };
    if (cache.report.fallbacks.indexOf("Текстові стилі бібліотеки недоступні — застосовано значення з макетів") < 0) {
      cache.report.fallbacks.push("Текстові стилі бібліотеки недоступні — застосовано значення з макетів");
    }
  }
  t.characters = chars || " ";
  t.fills = [await paint(colorToken, o.opacity)];
  if (o.align) t.textAlignHorizontal = o.align;
  if (o.upper) t.textCase = "UPPER";
  if (o.strike) t.textDecoration = "STRIKETHROUGH";
  return t;
}

// Текст, що розтягується на ширину батька і переносить рядки.
async function fillText(parent, name, chars, styleName, colorToken, opts) {
  const t = await text(name, chars, styleName, colorToken, opts);
  append(parent, t, true);
  t.textAutoResize = "HEIGHT";
  return t;
}

async function pill(name, chars, theme, size, kind) {
  const accent = kind === "accent";
  const p = frame(name, { dir: "row", gap: 6, pad: [6, 12, 6, 12], align: "CENTER", radius: 100 });
  p.fills = [await paint(accent ? theme.accent : theme.card, accent ? 1 : Math.max(theme.cardOpacity, 0.08))];
  const t = await text(name === "#badge" ? "badge-text" : "text", chars, size.micro, accent ? "Colors/Primary/default" : theme.text);
  p.appendChild(t);
  return p;
}

async function button(name, label, theme, size) {
  // Пробуємо справжній компонент «Button Main component» з бібліотеки.
  const comp = await importComponentSet(DS.componentSets.button);
  if (comp) {
    try {
      const inst = comp.createInstance();
      inst.name = name;
      const t = inst.findOne((n) => n.type === "TEXT");
      if (t) await setSlotText(t, label);
      return inst;
    } catch (e) { /* фолбек нижче */ }
  }
  const b = frame(name, { dir: "row", gap: 8, pad: [18, 32, 18, 32], align: "CENTER", justify: "CENTER", radius: 100 });
  b.fills = [await paint(theme.btn)];
  b.appendChild(await text("label", label, size.cta, theme.btnText));
  return b;
}

async function imageSlot(name, w, h, theme, bytes) {
  const r = figma.createRectangle();
  r.name = name;
  r.resize(w, h);
  r.cornerRadius = 24;
  if (bytes) {
    const img = figma.createImage(bytes);
    r.fills = [{ type: "IMAGE", scaleMode: "FILL", imageHash: img.hash }];
  } else {
    r.fills = [await paint(theme.card, theme.cardOpacity === 1 ? 1 : 0.12)];
  }
  return r;
}

async function sectionShell(type, theme, size, alt) {
  const s = frame(`Section / ${type}`, { dir: "col", gap: 0, pad: [size.padY, size.padX, size.padY, size.padX], align: "CENTER" });
  fixWidth(s, size.width);
  s.fills = [await paint(alt ? theme.alt : theme.page)];
  const inner = frame("content", { dir: "col", gap: size.gap, align: "MIN" });
  append(s, inner, true);
  return { section: s, inner };
}

async function heading(inner, sec, theme, size, center) {
  const align = center ? "CENTER" : "LEFT";
  const box = frame("heading", { dir: "col", gap: 12, align: center ? "CENTER" : "MIN" });
  append(inner, box, true);
  if (sec.badge) box.appendChild(await pill("#badge", sec.badge, theme, size, "accent"));
  if (sec.title) await fillText(box, "#title", sec.title, size.h2, theme.text, { align });
  if (sec.subtitle) await fillText(box, "#subtitle", sec.subtitle, size.body, theme.muted, { align });
  return box;
}

async function cards(inner, items, theme, size, opts) {
  const o = opts || {};
  const cols = o.cols || size.cols;
  const grid = frame("#items", { dir: cols > 1 ? "row" : "col", gap: size.gap, wrap: cols > 1 });
  append(inner, grid, true);
  const cardW = cols > 1 ? Math.floor((size.content - size.gap * (cols - 1)) / cols) : size.content;
  for (const it of items) {
    const c = frame("item", { dir: "col", gap: 10, pad: [24, 24, 24, 24], radius: 24 });
    c.fills = [await paint(theme.card, theme.cardOpacity)];
    grid.appendChild(c);
    fixWidth(c, cardW);
    if (o.numbered) c.appendChild(await pill("step", String(items.indexOf(it) + 1), theme, size, "accent"));
    if (it.title) await fillText(c, "#item-title", it.title, o.titleStyle || size.h3, theme.text);
    if (it.text) await fillText(c, "#item-text", it.text, size.small, theme.muted);
    if (it.meta) await fillText(c, "#item-meta", it.meta, size.micro, theme.text, { opacity: 0.7 });
  }
  return grid;
}

async function noteText(inner, sec, theme, size, center) {
  if (sec.note) await fillText(inner, "#note", sec.note, size.micro, theme.muted, { align: center ? "CENTER" : "LEFT" });
}

// ---------------------------------------------------------------------------
// Будівельники секцій (кодовий шлях)

const BUILDERS = {
  async header(sec, theme, size, ctx) {
    const wrap = frame("Section / header", { dir: "col" });
    fixWidth(wrap, size.width);
    if (sec.title) {
      const strip = frame("Giveaway strip", { dir: "row", gap: 16, pad: [14, 20, 14, 20], align: "CENTER", justify: "CENTER" });
      strip.fills = [await paint("Giveaway/bg")];
      append(wrap, strip, true);
      strip.appendChild(await text("#title", sec.title, size.micro, "Colors/Neutral/White"));
      if (sec.cta) strip.appendChild(await text("#cta", sec.cta, size.micro, "Giveaway/accent", { weight: "SemiBold" }));
    }
    const bar = frame("Main Row", { dir: "row", pad: [14, size.padX, 14, size.padX], align: "CENTER", justify: "CENTER" });
    bar.fills = [await paint(theme.page)];
    append(wrap, bar, true);
    const logo = await importComponent(ctx.language === "pl" ? DS.components.logoPL : DS.components.logo);
    if (logo) bar.appendChild(logo.createInstance());
    else bar.appendChild(await text("Logo", "Perla Helsa", size.h3, theme.text));
    return wrap;
  },

  async hero(sec, theme, size, ctx) {
    const s = frame("Section / hero", { dir: size.cols > 1 ? "row" : "col", gap: size.gap, pad: [size.padY, size.padX, size.padY, size.padX], align: "CENTER" });
    fixWidth(s, size.width);
    s.fills = [await paint(theme.page)];
    const card = frame("hero-card", { dir: "col", gap: 20, pad: [40, 40, 40, 40], radius: 32 });
    card.fills = [await paint("Colors/Neutral/White")];
    const colW = size.cols > 1 ? Math.floor((size.content - size.gap) / 2) : size.content;
    if (size.cols === 1) { card.paddingTop = card.paddingBottom = card.paddingLeft = card.paddingRight = 20; }
    const img = await imageSlot("#image", colW, size.cols > 1 ? 560 : 300, theme, ctx.image);
    if (size.cols === 1) s.appendChild(img);
    s.appendChild(card);
    fixWidth(card, colW);
    const dark = "Colors/Primary/default";
    if (sec.badge) card.appendChild(await pill("#badge", sec.badge, THEMES.light, size, "accent"));
    if (sec.title) await fillText(card, "#title", sec.title, size.hero, dark);
    if (sec.subtitle) await fillText(card, "#subtitle", sec.subtitle, size.body, "Color palette ui/Grey/500");
    if (sec.bullets && sec.bullets.length) {
      const list = frame("#bullets", { dir: "col", gap: 10 });
      append(card, list, true);
      for (const b of sec.bullets) {
        const row = frame("bullet", { dir: "row", gap: 10, align: "CENTER" });
        append(list, row, true);
        row.appendChild(await text("check", "✓", size.label, "Colors/Success/default"));
        const t = await text("#bullet", b, size.small, dark);
        append(row, t, true);
        t.textAutoResize = "HEIGHT";
      }
    }
    const buy = frame("buy", { dir: "row", gap: 16, align: "CENTER", wrap: true });
    append(card, buy, true);
    if (sec.cta) buy.appendChild(await button("#cta", sec.cta, THEMES.light, size));
    if (sec.old_price) buy.appendChild(await text("#old_price", sec.old_price, size.label, "Color palette ui/Grey/500", { strike: true }));
    if (sec.discount) buy.appendChild(await pill("#discount", sec.discount, THEMES.light, size, "accent"));
    if (size.cols > 1) s.appendChild(img);
    await noteText(card, sec, THEMES.light, size, false);
    return s;
  },

  async problem(sec, theme, size) {
    const sh = await sectionShell("problem", theme, size, false);
    await heading(sh.inner, sec, theme, size, true);
    await cards(sh.inner, sec.items || [], theme, size);
    await noteText(sh.inner, sec, theme, size, true);
    return sh.section;
  },

  async reasons_table(sec, theme, size) {
    const sh = await sectionShell("reasons_table", theme, size, true);
    await heading(sh.inner, sec, theme, size, true);
    const table = frame("#items", { dir: "col", gap: 0, radius: 24 });
    table.fills = [await paint(theme.card, theme.cardOpacity)];
    append(sh.inner, table, true);
    const head = { title: "ПРИЧИНА", text: "ЩО ВІДБУВАЄТЬСЯ", meta: "ЧОМУ ЦЕ ВАЖЛИВО" };
    const rows = [head].concat(sec.items || []);
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const row = frame(i === 0 ? "table-head" : "item", { dir: size.cols > 1 ? "row" : "col", gap: 24, pad: [20, 24, 20, 24] });
      row.strokes = [await paint(theme.line, 0.15)];
      row.strokeBottomWeight = 1; row.strokeTopWeight = 0; row.strokeLeftWeight = 0; row.strokeRightWeight = 0;
      append(table, row, true);
      const style = i === 0 ? size.micro : size.small;
      const cells = [["#item-title", r.title, i === 0 ? size.micro : size.label], ["#item-text", r.text, style], ["#item-meta", r.meta, style]];
      for (const cell of cells) {
        const t = await text(cell[0], cell[1] || " ", cell[2], i === 0 ? theme.muted : theme.text);
        append(row, t, true);
        t.textAutoResize = "HEIGHT";
        if (size.cols > 1) t.layoutGrow = 1;
      }
    }
    await noteText(sh.inner, sec, theme, size, true);
    return sh.section;
  },

  async products(sec, theme, size, ctx) {
    const sh = await sectionShell("products", theme, size, false);
    await heading(sh.inner, sec, theme, size, true);
    const grid = frame("#items", { dir: size.cols > 1 ? "row" : "col", gap: size.gap, wrap: size.cols > 1 });
    append(sh.inner, grid, true);
    const items = sec.items || [];
    const cols = Math.min(Math.max(items.length, 1), size.cols > 1 ? 3 : 1);
    const cardW = cols > 1 ? Math.floor((size.content - size.gap * (cols - 1)) / cols) : size.content;
    for (const it of items) {
      const c = frame("item", { dir: "col", gap: 12, pad: [20, 20, 24, 20], radius: 24 });
      c.fills = [await paint(theme.card, theme.cardOpacity)];
      grid.appendChild(c);
      fixWidth(c, cardW);
      append(c, await imageSlot("#image", cardW - 40, Math.round((cardW - 40) * 0.8), theme, ctx.image), true);
      if (it.meta) await fillText(c, "#item-meta", it.meta, size.micro, theme.muted);
      if (it.title) await fillText(c, "#item-title", it.title, size.h3, theme.text);
      if (it.text) await fillText(c, "#item-text", it.text, size.small, theme.muted);
    }
    if (sec.cta) sh.inner.appendChild(await button("#cta", sec.cta, theme, size));
    sh.inner.counterAxisAlignItems = "CENTER";
    await noteText(sh.inner, sec, theme, size, true);
    return sh.section;
  },

  async how_to_use(sec, theme, size) {
    const sh = await sectionShell("how_to_use", theme, size, true);
    await heading(sh.inner, sec, theme, size, false);
    await cards(sh.inner, sec.items || [], theme, size, { cols: size.cols > 1 ? 4 : 1, numbered: true, titleStyle: size.label });
    await noteText(sh.inner, sec, theme, size, false);
    return sh.section;
  },

  async offer(sec, theme, size) {
    const sh = await sectionShell("offer", theme, size, false);
    sh.inner.counterAxisAlignItems = "CENTER";
    await heading(sh.inner, sec, theme, size, true);
    const list = frame("#items", { dir: "col", gap: 12 });
    append(sh.inner, list, true);
    const items = sec.items || [];
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const row = frame("item", { dir: "row", gap: 16, pad: [20, 24, 20, 24], radius: 20, align: "CENTER" });
      row.fills = [await paint(theme.card, theme.cardOpacity)];
      if (i === 0) { row.strokes = [await paint(theme.accent)]; row.strokeWeight = 2; }
      append(list, row, true);
      const left = frame("info", { dir: "col", gap: 6 });
      append(row, left, true);
      left.layoutGrow = 1;
      if (it.title) await fillText(left, "#item-title", it.title, size.label, theme.text);
      if (it.text) await fillText(left, "#item-text", it.text, size.small, theme.muted);
      if (it.meta) row.appendChild(await text("#item-meta", it.meta, size.cta, theme.text));
    }
    if (sec.cta) sh.inner.appendChild(await button("#cta", sec.cta, theme, size));
    await noteText(sh.inner, sec, theme, size, true);
    return sh.section;
  },

  async trust(sec, theme, size, ctx) {
    const sh = await sectionShell("trust", theme, size, true);
    await heading(sh.inner, sec, theme, size, false);
    if (sec.body) await fillText(sh.inner, "#body", sec.body, size.body, theme.muted);
    if (ctx.image) append(sh.inner, await imageSlot("#image", size.content, size.cols > 1 ? 420 : 220, theme, ctx.image), true);
    await cards(sh.inner, sec.items || [], theme, size);
    await noteText(sh.inner, sec, theme, size, false);
    return sh.section;
  },

  async googled(sec, theme, size) {
    const sh = await sectionShell("googled", theme, size, false);
    sh.inner.counterAxisAlignItems = "CENTER";
    await heading(sh.inner, { title: sec.title, badge: sec.badge }, theme, size, true);
    const box = frame("search", { dir: "col", gap: 0, pad: [8, 8, 8, 8], radius: 24 });
    box.fills = [await paint(theme.card, theme.cardOpacity)];
    append(sh.inner, box, true);
    const bar = frame("search-bar", { dir: "row", gap: 12, pad: [16, 20, 16, 20], radius: 16, align: "CENTER" });
    bar.fills = [await paint("Colors/Neutral/White")];
    append(box, bar, true);
    bar.appendChild(await text("icon", "⌕", size.label, "Color palette ui/Grey/500"));
    const q = await text("#subtitle", sec.subtitle || " ", size.small, "Colors/Primary/default");
    append(bar, q, true);
    q.textAutoResize = "HEIGHT";
    const list = frame("#items", { dir: "col", gap: 0 });
    append(box, list, true);
    for (const it of sec.items || []) {
      const row = frame("item", { dir: "row", gap: 12, pad: [14, 20, 14, 20], align: "CENTER" });
      append(list, row, true);
      row.appendChild(await text("icon", "⌕", size.micro, theme.muted));
      const t = await text("#item-title", it.title, size.small, theme.text);
      append(row, t, true);
      t.textAutoResize = "HEIGHT";
    }
    const foot = frame("answer", { dir: size.cols > 1 ? "row" : "col", gap: 16, pad: [16, 20, 16, 20], radius: 16, align: size.cols > 1 ? "CENTER" : "MIN" });
    foot.fills = [await paint(theme.card, theme.cardOpacity)];
    append(box, foot, true);
    if (sec.body) {
      const b = await text("#body", sec.body, size.small, theme.text);
      append(foot, b, true);
      b.textAutoResize = "HEIGHT";
      if (size.cols > 1) b.layoutGrow = 1;
    }
    if (sec.cta) foot.appendChild(await button("#cta", sec.cta, theme, size));
    return sh.section;
  },

  async ugc(sec, theme, size, ctx) {
    const sh = await sectionShell("ugc", theme, size, true);
    await heading(sh.inner, sec, theme, size, true);
    const row = frame("#items", { dir: "row", gap: 16, wrap: true, justify: "CENTER" });
    append(sh.inner, row, true);
    const w = size.cols > 1 ? 228 : 165;
    for (const it of sec.items || []) {
      const c = frame("item", { dir: "col", gap: 8 });
      row.appendChild(c);
      c.appendChild(await imageSlot("#image", w, Math.round(w * 16 / 9), theme, ctx.image));
      if (it.title) c.appendChild(await text("#item-title", it.title, size.label, theme.text));
      if (it.meta) c.appendChild(await text("#item-meta", it.meta, size.micro, theme.muted));
    }
    return sh.section;
  },

  async reviews(sec, theme, size) {
    const sh = await sectionShell("reviews", theme, size, false);
    await heading(sh.inner, sec, theme, size, true);
    await cards(sh.inner, sec.items || [], theme, size, { titleStyle: size.label });
    return sh.section;
  },

  async faq(sec, theme, size) {
    const sh = await sectionShell("faq", theme, size, true);
    await heading(sh.inner, sec, theme, size, false);
    const list = frame("#items", { dir: "col", gap: 12 });
    append(sh.inner, list, true);
    for (const it of sec.items || []) {
      const q = frame("item", { dir: "col", gap: 8, pad: [20, 24, 20, 24], radius: 16 });
      q.fills = [await paint(theme.card, theme.cardOpacity)];
      append(list, q, true);
      if (it.meta) await fillText(q, "#item-meta", it.meta, size.micro, theme.muted);
      await fillText(q, "#item-title", it.title, size.label, theme.text);
      if (it.text) await fillText(q, "#item-text", it.text, size.small, theme.muted);
    }
    return sh.section;
  },

  async final_cta(sec, theme, size, ctx) {
    const sh = await sectionShell("final_cta", theme, size, false);
    sh.inner.counterAxisAlignItems = "CENTER";
    if (ctx.image) {
      const img = figma.createImage(ctx.image);
      sh.section.fills = [await paint(theme.page), { type: "IMAGE", scaleMode: "FILL", imageHash: img.hash, opacity: 0.85 }];
    }
    await heading(sh.inner, sec, theme, size, true);
    if (sec.body) await fillText(sh.inner, "#body", sec.body, size.body, theme.text, { align: "CENTER" });
    if (sec.cta) sh.inner.appendChild(await button("#cta", sec.cta, theme, size));
    return sh.section;
  },

  async disclaimer(sec, theme, size) {
    const s = frame("Section / disclaimer", { dir: "row", pad: [20, size.padX, 20, size.padX], align: "CENTER", justify: "CENTER" });
    fixWidth(s, size.width);
    s.fills = [await paint("Color palette ui/Grey/50")];
    const t = await text("#body", sec.body || sec.note || " ", size.micro, "Colors/Primary/default", { align: "CENTER" });
    append(s, t, true);
    t.textAutoResize = "HEIGHT";
    return s;
  },

  async footer(sec, theme, size, ctx) {
    const sh = await sectionShell("footer", theme, size, true);
    const logo = await importComponent(ctx.language === "pl" ? DS.components.logoPL : DS.components.logo);
    if (logo) sh.inner.appendChild(logo.createInstance());
    if (sec.title) await fillText(sh.inner, "#title", sec.title, size.h3, theme.text);
    if (sec.cta) sh.inner.appendChild(await button("#cta", sec.cta, theme, size));
    if (sec.body) await fillText(sh.inner, "#body", sec.body, size.micro, theme.muted);
    return sh.section;
  },
};

// ---------------------------------------------------------------------------
// Шаблони дизайнерів (сторінка «🧩 Perla templates»)

let templateIndex = null;

async function loadTemplates() {
  templateIndex = {};
  const page = figma.root.children.find((p) => p.name === TEMPLATE_PAGE_NAME);
  if (!page) return templateIndex;
  await page.loadAsync();
  const frames = page.findAll((n) => /^tpl\//.test(n.name) && (n.type === "FRAME" || n.type === "COMPONENT" || n.type === "INSTANCE"));
  for (const f of frames) templateIndex[f.name.trim()] = f;
  return templateIndex;
}

async function setSlotText(node, value) {
  if (!node || node.type !== "TEXT") return;
  if (!value) { node.visible = false; return; }
  const fonts = node.characters.length
    ? node.getRangeAllFontNames(0, node.characters.length)
    : (node.fontName === figma.mixed ? [] : [node.fontName]);
  await Promise.all(fonts.map((f) => figma.loadFontAsync(f)));
  node.characters = value;
}

async function setSlotValue(root, slot, value) {
  const node = root.name === slot ? root : root.findOne((n) => n.name === slot);
  if (!node) return;
  if (node.type === "TEXT") return setSlotText(node, value);
  // Кнопка/плашка як фрейм або інстанс — пишемо в перший текстовий шар.
  if (!value) { node.visible = false; return; }
  const t = node.findOne ? node.findOne((n) => n.type === "TEXT") : null;
  if (t) await setSlotText(t, value);
}

async function fillRepeater(root, containerName, values, fillOne) {
  const container = root.findOne((n) => n.name === containerName);
  if (!container || !("children" in container) || !container.children.length) return;
  // Прототип — перший шар з назвою «item»/«bullet» (інші шари, напр. шапка таблиці, лишаються), інакше перший шар.
  const proto = container.children.find((c) => c.name === "item" || c.name === "bullet") || container.children[0];
  if (!values.length) { container.visible = false; return; }
  for (const child of container.children.slice()) if (child !== proto && child.name === proto.name) child.remove();
  let index = container.children.indexOf(proto);
  for (let i = 0; i < values.length; i++) {
    const node = i === 0 ? proto : proto.clone();
    if (i > 0) container.insertChild(++index, node);
    await fillOne(node, values[i]);
  }
}

async function fillTemplate(tpl, sec, image) {
  // Відв'язуємо від компонента: у повторювачах (#items, #bullets) треба додавати/видаляти дочірні шари.
  let node = tpl.type === "COMPONENT" ? tpl.createInstance() : tpl.clone();
  if (node.type === "INSTANCE") node = node.detachInstance();
  for (const field of ["badge", "title", "subtitle", "body", "cta", "price", "old_price", "discount", "note"]) {
    await setSlotValue(node, `#${field}`, sec[field]);
  }
  await fillRepeater(node, "#bullets", sec.bullets || [], async (row, value) => {
    const t = row.type === "TEXT" ? row : (row.findOne((n) => n.name === "#bullet") || row.findOne((n) => n.type === "TEXT"));
    await setSlotText(t, value);
  });
  await fillRepeater(node, "#items", sec.items || [], async (card, it) => {
    await setSlotValue(card, "#item-title", it.title);
    await setSlotValue(card, "#item-text", it.text);
    await setSlotValue(card, "#item-meta", it.meta);
  });
  if (image) {
    const img = figma.createImage(image);
    const slots = node.findAll((n) => n.name === "#image" && "fills" in n);
    for (const s of slots) s.fills = [{ type: "IMAGE", scaleMode: "FILL", imageHash: img.hash }];
  }
  return node;
}

// ---------------------------------------------------------------------------
// Збірка лендингу

async function resolvePage(dest) {
  if (dest.pageId === "__new__") {
    const p = figma.createPage();
    p.name = dest.newPageName || "Лендинги";
    return p;
  }
  const p = figma.root.children.find((x) => x.id === dest.pageId);
  return p || figma.currentPage;
}

function rightmostX(page) {
  let max = 0;
  for (const n of page.children) max = Math.max(max, n.x + n.width);
  return page.children.length ? max + 400 : 0;
}

async function buildLanding(payload) {
  resetCache();
  const brief = payload.brief;
  const landing = payload.landing;
  const images = payload.images || {}; // sectionIndex -> Uint8Array
  const dest = payload.destination;
  const theme = THEMES[dest.theme] || THEMES.light;
  const formats = dest.formats && dest.formats.length ? dest.formats : ["desktop"];

  await baseFont();
  await loadTemplates();
  const page = await resolvePage(dest);
  await page.loadAsync();
  await figma.setCurrentPageAsync(page);

  let x = rightmostX(page);
  const created = [];
  const total = formats.length * landing.sections.length;
  let done = 0;

  for (const fmt of formats) {
    const size = SIZES[fmt];
    const root = frame(`${landing.name} — ${fmt === "desktop" ? "main desktop" : "main mobile"}`, { dir: "col" });
    fixWidth(root, size.width);
    root.fills = [await paint(theme.page)];
    root.x = x;
    root.y = 0;
    page.appendChild(root);

    for (let i = 0; i < landing.sections.length; i++) {
      const sec = landing.sections[i];
      const ctx = { image: images[i] || null, language: brief.language };
      const tpl = templateIndex[`tpl/${sec.type}/${fmt}`] || templateIndex[`tpl/${sec.type}`];
      let node;
      try {
        if (tpl) {
          node = await fillTemplate(tpl, sec, ctx.image);
          cache.report.templates++;
        } else {
          const builder = BUILDERS[sec.type] || BUILDERS.problem;
          node = await builder(sec, theme, size, ctx);
        }
      } catch (e) {
        node = frame(`Section / ${sec.type} — помилка`, { dir: "col", pad: [24, 24, 24, 24] });
        node.fills = [await paint("Colors/Error/default", 0.1)];
        node.appendChild(await text("error", `Не вдалося зібрати секцію: ${e.message}`, "Body/Body-3/Regular", "Colors/Error/default"));
      }
      node.name = `${String(i + 1).padStart(2, "0")} · ${sec.type}`;
      node.setPluginData("perla-section", JSON.stringify({ type: sec.type, index: i }));
      append(root, node, true);
      done++;
      figma.ui.postMessage({ type: "progress", done, total });
    }

    root.setPluginData("perla-landing", JSON.stringify({ name: landing.name, createdAt: new Date().toISOString(), brief }));
    created.push(root);
    x += size.width + 200;
  }

  // Копірайт поруч з макетом — дизайнерці й редакторці під рукою.
  const sheet = await copySheet(landing, x);
  page.appendChild(sheet);
  created.push(sheet);

  figma.currentPage.selection = created;
  figma.viewport.scrollAndZoomIntoView(created);

  const link = figma.fileKey
    ? `https://www.figma.com/design/${figma.fileKey}/?node-id=${encodeURIComponent(created[0].id.replace(":", "-"))}`
    : null;
  return { link, nodeIds: created.map((n) => n.id), report: cache.report, pageName: page.name };
}

async function copySheet(landing, x) {
  const size = SIZES.desktop;
  const sheet = frame(`${landing.name} — копірайт`, { dir: "col", gap: 24, pad: [48, 48, 48, 48], radius: 24 });
  fixWidth(sheet, 900);
  sheet.fills = [await paint("Colors/Neutral/White")];
  sheet.strokes = [await paint("Color palette ui/Grey/100")];
  sheet.x = x; sheet.y = 0;
  await fillText(sheet, "title", `Копірайт: ${landing.name}`, "Heading/H2/Medium", "Colors/Primary/default");
  await fillText(sheet, "seo", `SEO title: ${landing.seo_title}\nMeta: ${landing.meta_description}`, size.small, "Color palette ui/Grey/500");
  for (let i = 0; i < landing.sections.length; i++) {
    const s = landing.sections[i];
    const lines = [];
    ["badge", "title", "subtitle", "body", "cta", "price", "old_price", "discount", "note"].forEach((k) => { if (s[k]) lines.push(`${k}: ${s[k]}`); });
    (s.bullets || []).forEach((b) => lines.push(`• ${b}`));
    (s.items || []).forEach((it, j) => lines.push(`${j + 1}) ${[it.title, it.text, it.meta].filter(Boolean).join(" — ")}`));
    await fillText(sheet, `section ${i + 1}`, `${i + 1}. ${s.type.toUpperCase()}\n${lines.join("\n")}`, size.small, "Colors/Primary/default");
  }
  if (landing.open_questions && landing.open_questions.length) {
    await fillText(sheet, "open-questions", `Уточнити:\n${landing.open_questions.map((q) => `— ${q}`).join("\n")}`, size.small, "Colors/Error/default");
  }
  return sheet;
}

// Сторінка шаблонів: генерує кожну секцію з демо-текстом, щоб дизайнерки могли перемалювати її
// справжніми компонентами, зберігши імена слотів (#title, #items, …).
async function createTemplatesPage(sectionTypes) {
  resetCache();
  await baseFont();
  let page = figma.root.children.find((p) => p.name === TEMPLATE_PAGE_NAME);
  if (!page) { page = figma.createPage(); page.name = TEMPLATE_PAGE_NAME; }
  await page.loadAsync();
  await figma.setCurrentPageAsync(page);
  const demoItem = { title: "Заголовок картки", text: "Текст картки — одне-два речення.", meta: "Мета · дозування" };
  const demo = {
    badge: "4.8 • 1340+ клієнтів", title: "Заголовок секції", subtitle: "Підзаголовок — одне речення про вигоду",
    body: "Основний текст секції.", bullets: ["Перша вигода", "Друга вигода", "Третя вигода"],
    items: [demoItem, demoItem, demoItem], cta: "Замовити набір за 1 690 ₴", price: "1 690 ₴", old_price: "2 490 ₴",
    discount: "- 800 ₴", note: "Дисклеймер або підпис під блоком.",
  };
  let y = 0;
  const made = [];
  for (const fmt of ["desktop", "mobile"]) {
    let x = fmt === "desktop" ? 0 : 2200;
    y = 0;
    for (const type of sectionTypes) {
      if (templateIndex && templateIndex[`tpl/${type}/${fmt}`]) continue;
      const builder = BUILDERS[type];
      if (!builder) continue;
      const node = await builder(Object.assign({ type }, demo), THEMES.light, SIZES[fmt], { image: null, language: "uk" });
      node.name = `tpl/${type}/${fmt}`;
      page.appendChild(node);
      node.x = x; node.y = y;
      y += node.height + 120;
      made.push(node);
    }
  }
  figma.viewport.scrollAndZoomIntoView(made.length ? made : page.children);
  return { count: made.length, report: cache.report };
}

// Текст виділеного фрейму (або фрейму з посилання на цей файл) як референс структури.
async function extractReference(nodeId) {
  let node = null;
  if (nodeId) node = await figma.getNodeByIdAsync(nodeId);
  if (!node && figma.currentPage.selection.length) node = figma.currentPage.selection[0];
  if (!node) return { error: "Виділіть фрейм-референс або вставте посилання на фрейм з цього файлу" };
  const lines = [];
  const walk = (n, depth) => {
    if (n.visible === false) return;
    if (n.type === "TEXT") {
      const t = n.characters.replace(/\s+/g, " ").trim();
      if (t) lines.push(`${"  ".repeat(Math.min(depth, 4))}${t}`);
      return;
    }
    if ((n.type === "FRAME" || n.type === "SECTION" || n.type === "INSTANCE") && depth <= 2 && "children" in n) {
      lines.push(`${"  ".repeat(Math.min(depth, 4))}[${n.name}]`);
    }
    if ("children" in n) n.children.forEach((c) => walk(c, depth + 1));
  };
  walk(node, 0);
  return { name: node.name, text: lines.join("\n").slice(0, 12000) };
}

// ---------------------------------------------------------------------------
// Повідомлення з UI

figma.ui.onmessage = async (msg) => {
  try {
    if (msg.type === "init") {
      const settings = (await figma.clientStorage.getAsync("perla-settings")) || {};
      const pages = figma.root.children.map((p) => ({ id: p.id, name: p.name }));
      await loadTemplates();
      figma.ui.postMessage({
        type: "init",
        settings,
        pages,
        currentPageId: figma.currentPage.id,
        fileName: figma.root.name,
        templates: Object.keys(templateIndex),
      });
    } else if (msg.type === "save-settings") {
      await figma.clientStorage.setAsync("perla-settings", msg.settings);
      figma.ui.postMessage({ type: "settings-saved" });
    } else if (msg.type === "save-draft") {
      await figma.clientStorage.setAsync("perla-draft", msg.draft);
    } else if (msg.type === "load-draft") {
      figma.ui.postMessage({ type: "draft", draft: (await figma.clientStorage.getAsync("perla-draft")) || null });
    } else if (msg.type === "extract-reference") {
      figma.ui.postMessage(Object.assign({ type: "reference" }, await extractReference(msg.nodeId)));
    } else if (msg.type === "build") {
      const result = await buildLanding(msg.payload);
      figma.ui.postMessage(Object.assign({ type: "built" }, result));
      figma.notify(`Лендинг «${msg.payload.landing.name}» зібрано на сторінці «${result.pageName}»`);
    } else if (msg.type === "create-templates") {
      await loadTemplates();
      const r = await createTemplatesPage(msg.sectionTypes);
      figma.ui.postMessage({ type: "templates-created", count: r.count, report: r.report });
    } else if (msg.type === "resize") {
      figma.ui.resize(msg.width, msg.height);
    }
  } catch (e) {
    figma.ui.postMessage({ type: "error", error: String(e && e.message ? e.message : e) });
  }
};
