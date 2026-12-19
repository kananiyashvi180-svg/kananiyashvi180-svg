import { mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import * as simpleIcons from "simple-icons";
import subsetFont from "subset-font";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = resolve(__dirname, "..");
const CONFIG_PATH = resolve(__dirname, "config.json");
const DATA_PATH = resolve(__dirname, "data", "github.json");
const CARDS_DIR = resolve(__dirname, "cards");
const README_PATH = resolve(ROOT_DIR, "README.md");

const FONT_REGULAR_BUF = readFileSync(
  resolve(__dirname, "assets", "fonts", "JetBrainsMono-Regular.ttf")
);
const FONT_BOLD_BUF = readFileSync(
  resolve(__dirname, "assets", "fonts", "JetBrainsMono-Bold.ttf")
);

const LINKEDIN_SVG_PATH =
  "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z";

const PIXEL_FONT_5X7 = {
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  C: [".####", "#....", "#....", "#....", "#....", "#....", ".####"],
  D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  G: [".####", "#....", "#....", "#..##", "#...#", "#...#", ".####"],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  I: [".###.", "..#..", "..#..", "..#..", "..#..", "..#..", ".###."],
  J: ["..###", "...#.", "...#.", "...#.", "#..#.", "#..#.", ".##.."],
  K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#...#", "#...#", "#...#", "#...#"],
  N: ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
  Q: [".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  V: ["#...#", "#...#", "#...#", "#...#", ".#.#.", ".#.#.", "..#.."],
  W: ["#...#", "#...#", "#...#", "#...#", "#.#.#", "##.##", "#...#"],
  X: ["#...#", "#...#", ".#.#.", "..#..", ".#.#.", "#...#", "#...#"],
  Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
  Z: ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
  "0": [".###.", "#..##", "#.#.#", "#.#.#", "##..#", "#...#", ".###."],
  "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
  "2": [".###.", "#...#", "....#", "..##.", ".#...", "#....", "#####"],
  "3": ["####.", "....#", "....#", ".###.", "....#", "....#", "####."],
  "4": ["#...#", "#...#", "#...#", "#####", "....#", "....#", "....#"],
  "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  "6": [".###.", "#....", "#....", "####.", "#...#", "#...#", ".###."],
  "7": ["#####", "....#", "...#.", "..#..", ".#...", ".#...", ".#..."],
  "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  "9": [".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."],
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
  "-": [".....", ".....", ".....", "#####", ".....", ".....", "....."],
  ".": [".....", ".....", ".....", ".....", ".....", "..##.", "..##."],
};

function escapeXml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function unescapeXml(str) {
  return str
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'");
}

function extractSubsetChars(svgMarkup) {
  const withoutTags = svgMarkup
    .replace(/<title>[\s\S]*?<\/title>/g, " ")
    .replace(/<[^>]+>/g, " ");
  const rawText = unescapeXml(withoutTags);
  const chars = new Set([...rawText, ..." 0123456789.,:-+/>()[]"]);
  return Array.from(chars).join("");
}

const fontSubsetCache = new Map();

async function getFontCss(chars) {
  const sortedKey = Array.from(new Set(chars)).sort().join("");
  if (fontSubsetCache.has(sortedKey)) {
    return fontSubsetCache.get(sortedKey);
  }
  const [regularSub, boldSub] = await Promise.all([
    subsetFont(FONT_REGULAR_BUF, sortedKey, { targetFormat: "woff2" }),
    subsetFont(FONT_BOLD_BUF, sortedKey, { targetFormat: "woff2" }),
  ]);

  const css = `
@font-face {
  font-family: 'JetBrains Mono';
  font-style: normal;
  font-weight: 400;
  src: url(data:font/woff2;base64,${regularSub.toString("base64")}) format('woff2');
}
@font-face {
  font-family: 'JetBrains Mono';
  font-style: normal;
  font-weight: 700;
  src: url(data:font/woff2;base64,${boldSub.toString("base64")}) format('woff2');
}`;
  fontSubsetCache.set(sortedKey, css);
  return css;
}

function buildWaveKeyframes({
  prefix,
  count,
  cycleSeconds,
  buildEndPercent,
  holdEndPercent,
  clearEndPercent,
  fromTransform = "translateY(4px) scale(0.86)",
  endTransform = "scale(0.92)",
  useFlip = false,
}) {
  const rules = [];
  for (let i = 0; i < count; i += 1) {
    const start = Number(((i / Math.max(1, count)) * (buildEndPercent - 5)).toFixed(2));
    const end = Number(Math.min(buildEndPercent, start + 5.5).toFixed(2));
    const name = `${prefix}${i}`;
    if (useFlip) {
      rules.push(`
@keyframes ${name} {
  0%, ${start}% { opacity: 0; transform: scaleX(0.14) scaleY(0.9); }
  ${end}%, ${holdEndPercent}% { opacity: 1; transform: scaleX(1) scaleY(1); }
  ${clearEndPercent}%, 100% { opacity: 0; transform: scaleX(0.86) scaleY(0.96); }
}
.${name} {
  animation: ${name} ${cycleSeconds}s cubic-bezier(0.22, 1, 0.36, 1) infinite;
  transform-box: fill-box;
  transform-origin: center;
}`);
    } else {
      rules.push(`
@keyframes ${name} {
  0%, ${start}% { opacity: 0; transform: ${fromTransform}; }
  ${end}%, ${holdEndPercent}% { opacity: 1; transform: translateY(0) scale(1); }
  ${clearEndPercent}%, 100% { opacity: 0; transform: ${endTransform}; }
}
.${name} {
  animation: ${name} ${cycleSeconds}s cubic-bezier(0.22, 1, 0.36, 1) infinite;
  transform-box: fill-box;
  transform-origin: center;
}`);
    }
  }
  return rules.join("\n");
}

function getIconData(iconKey, isDark, fallbackColor) {
  if (iconKey === "linkedin") {
    return {
      path: LINKEDIN_SVG_PATH,
      color: isDark ? "#FBF3EC" : "#0A66C2",
    };
  }
  const iconObj = simpleIcons[iconKey];
  if (!iconObj) {
    return {
      path: "M12 2L2 7l10 5 10-5-10-5zm0 7l-10 5 10 5 10-5-10-5z",
      color: fallbackColor,
    };
  }
  const rawHex = `#${iconObj.hex}`;
  const r = parseInt(iconObj.hex.slice(0, 2), 16);
  const g = parseInt(iconObj.hex.slice(2, 4), 16);
  const b = parseInt(iconObj.hex.slice(4, 6), 16);
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;

  // Preserve readability of dark brand marks (Next.js, Express, GitHub) on dark cards
  const color = isDark && lum < 72 ? "#FBF3EC" : rawHex;
  return { path: iconObj.path, color };
}

function wrapLines(text, maxChars) {
  const words = String(text).trim().split(/\s+/);
  const lines = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function formatNumber(n) {
  return Number(n || 0).toLocaleString("en-US");
}

function formatDateShort(iso) {
  if (!iso) return "—";
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

async function wrapSvg({
  width,
  height,
  title,
  theme,
  extraCss,
  body,
  radius = 16,
}) {
  const chars = extractSubsetChars(body);
  const fontCss = await getFontCss(chars);

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(title)}">
  <title>${escapeXml(title)}</title>
  <style><![CDATA[
    ${fontCss}
    * { box-sizing: border-box; }
    text {
      font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      dominant-baseline: alphabetic;
    }
    ${extraCss}
    @media (prefers-reduced-motion: reduce) {
      * {
        animation: none !important;
        transition: none !important;
        opacity: 1 !important;
        transform: none !important;
      }
      .sweep-layer {
        opacity: 0 !important;
      }
    }
  ]]></style>
  <rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="${radius}" fill="${theme.background}" stroke="${theme.border}" stroke-width="1.5"/>
  ${body}
</svg>
`;
}

async function loadPortraitDataUri(portraitPath) {
  const fullPath = resolve(ROOT_DIR, portraitPath);
  const image = sharp(fullPath);
  const meta = await image.metadata();
  const buffer = await image.png({ compressionLevel: 9 }).toBuffer();
  return {
    dataUri: `data:image/png;base64,${buffer.toString("base64")}`,
    width: meta.width || 1024,
    height: meta.height || 974,
  };
}

function renderCardHeaderCornerDots(theme, x, y, count = 4) {
  const rects = [];
  for (let i = 0; i < count; i += 1) {
    rects.push(
      `<rect x="${x + i * 11}" y="${y}" width="7" height="7" rx="1.8" fill="${theme.pixels[(i + 1) % theme.pixels.length]}"/>`
    );
  }
  return rects.join("");
}

function renderSampleBadge(theme, x, y) {
  return `<g>
    <rect x="${x}" y="${y}" width="92" height="22" rx="5" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>
    <rect x="${x + 8}" y="${y + 7}" width="7" height="7" rx="1.5" fill="${theme.pixels[3]}"/>
    <text x="${x + 20}" y="${y + 15}" font-size="10.5" font-weight="700" fill="${theme.secondaryText}">Sample Data</text>
  </g>`;
}

// Card 1: Animated Header (1280 x 420)
async function buildHeaderCard(config, theme, themeName, portraitAsset) {
  const width = 1280;
  const height = 420;
  const isDark = themeName === "dark";
  const { cycleSeconds, buildEndPercent, holdEndPercent, clearEndPercent } =
    config.animation;

  const waveCss = buildWaveKeyframes({
    prefix: "hw",
    count: 16,
    cycleSeconds,
    buildEndPercent,
    holdEndPercent,
    clearEndPercent,
    fromTransform: "scale(0.45)",
    endTransform: "scale(0.8)",
  });

  const sweepCss = `
@keyframes headerSweep {
  0%, ${buildEndPercent + 4}% { transform: translateX(-260px) skewX(-20deg); opacity: 0; }
  ${buildEndPercent + 8}% { opacity: 0.72; }
  ${buildEndPercent + 26}% { transform: translateX(720px) skewX(-20deg); opacity: 0; }
  100% { transform: translateX(720px) skewX(-20deg); opacity: 0; }
}
.sweep-bar {
  animation: headerSweep ${cycleSeconds}s ease-in-out infinite;
}`;

  // Left Embedded Transparent Halftone Portrait with Crimson/Obsidian Theme-Blended Aura
  const frameH = 344;
  const frameW = Math.round(frameH * (portraitAsset.width / portraitAsset.height));
  const frameX = 46;
  const frameY = 38;
  const auraCx = Math.round(frameX + frameW / 2);
  const auraCy = Math.round(frameY + frameH / 2 + 8);
  const accentStroke = isDark ? "#FF5A5E" : "#E1141A";

  const auraDots = [];
  for (let gy = 36; gy <= 384; gy += 12) {
    for (let gx = 36; gx <= 416; gx += 12) {
      const dist = Math.hypot((gx - auraCx) * 0.92, (gy - auraCy) * 0.88);
      if (dist > 194 || dist < 34) continue;
      const t = 1 - dist / 194;
      const r = Number((1.05 + t * 2.15).toFixed(2));
      const color = theme.pixels[Math.min(3, Math.floor(t * 3.8))];
      const op = Number(((isDark ? 0.22 : 0.18) + t * (isDark ? 0.52 : 0.44)).toFixed(2));
      auraDots.push(`<circle cx="${gx}" cy="${gy}" r="${r}" fill="${color}" fill-opacity="${op}"/>`);
    }
  }

  // Right 5x7 Pixel Font Name (YASHVI) animated left-to-right
  const nameChars = Array.from(
    String(config.profile.displayName || "YASHVI").toUpperCase()
  );
  const nameStartX = 446;
  const nameStartY = 104;
  const fontCellStep = 17;
  const fontCellSize = 14;
  const charGap = 20;
  const charWidth = 5 * fontCellStep;

  const namePixels = [];
  nameChars.forEach((ch, charIdx) => {
    const bitmap = PIXEL_FONT_5X7[ch] || PIXEL_FONT_5X7[" "];
    const originX = nameStartX + charIdx * (charWidth + charGap);
    const wave = Math.min(15, 2 + charIdx * 2);
    bitmap.forEach((rowStr, rIdx) => {
      for (let cIdx = 0; cIdx < rowStr.length; cIdx += 1) {
        const px = originX + cIdx * fontCellStep;
        const py = nameStartY + rIdx * fontCellStep;
        if (rowStr[cIdx] === "#") {
          const accentColor =
            rIdx < 2
              ? theme.pixels[4]
              : rIdx < 5
                ? theme.pixels[3]
                : theme.pixels[2];
          namePixels.push(
            `<rect class="hw${wave}" x="${px}" y="${py}" width="${fontCellSize}" height="${fontCellSize}" rx="2.8" fill="${accentColor}"/>`
          );
        } else {
          namePixels.push(
            `<rect x="${px}" y="${py}" width="${fontCellSize}" height="${fontCellSize}" rx="2.8" fill="${theme.surface}" opacity="0.5"/>`
          );
        }
      }
    });
  });

  const totalNameWidth = nameChars.length * (charWidth + charGap) - charGap;

  // Decorative subtle corner matrix on far right
  const decoBlocks = [];
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 10; col += 1) {
      if ((row + col) % 3 === 0 || (col > 5 && row < 2)) {
        const shade = theme.pixels[(row + col) % theme.pixels.length];
        decoBlocks.push(
          `<rect class="hw${Math.min(15, 8 + col)}" x="${1096 + col * 13}" y="${42 + row * 13}" width="9" height="9" rx="2" fill="${shade}" opacity="0.72"/>`
        );
      }
    }
  }

  const body = `
  <defs>
    <radialGradient id="portraitAura-${themeName}" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${isDark ? "#9A1218" : "#F08A80"}" stop-opacity="${isDark ? "0.38" : "0.30"}"/>
      <stop offset="62%" stop-color="${isDark ? "#5A0D12" : "#F7C6BF"}" stop-opacity="${isDark ? "0.18" : "0.14"}"/>
      <stop offset="100%" stop-color="${theme.background}" stop-opacity="0"/>
    </radialGradient>
    <clipPath id="nameSweepClip">
      <rect x="${nameStartX - 8}" y="${nameStartY - 8}" width="${totalNameWidth + 16}" height="${7 * fontCellStep + 16}" rx="8"/>
    </clipPath>
    <linearGradient id="sweepGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${theme.primaryText}" stop-opacity="0"/>
      <stop offset="50%" stop-color="${isDark ? "#FBF3EC" : "#FFFFFF"}" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="${theme.primaryText}" stop-opacity="0"/>
    </linearGradient>
  </defs>

  <!-- Crimson/Obsidian Theme-Blended Halftone Aura & Editorial Corner Ticks -->
  <g class="hw0">
    <circle cx="${auraCx}" cy="${auraCy}" r="196" fill="url(#portraitAura-${themeName})"/>
    ${auraDots.join("\n    ")}
    <path d="M 38 52 L 38 32 L 58 32" fill="none" stroke="${accentStroke}" stroke-width="2" stroke-linecap="round"/>
    <path d="M 396 388 L 416 388 L 416 368" fill="none" stroke="${accentStroke}" stroke-width="2" stroke-linecap="round"/>
    <rect x="44" y="38" width="6" height="6" rx="1.5" fill="${accentStroke}"/>
    <rect x="404" y="376" width="6" height="6" rx="1.5" fill="${accentStroke}"/>
  </g>

  <!-- Embedded Seamless Transparent Full-Color Halftone Portrait -->
  <g class="hw1">
    <image href="${portraitAsset.dataUri}" x="${frameX}" y="${frameY}" width="${frameW}" height="${frameH}" preserveAspectRatio="xMidYMid meet"/>
  </g>

  <!-- Top-right pixel matrix accent & terminal tag -->
  <g>
    <rect x="446" y="46" width="238" height="30" rx="7" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>
    <rect class="hw1" x="458" y="57" width="8" height="8" rx="2" fill="${theme.pixels[3]}"/>
    <text x="474" y="65" font-size="12" font-weight="700" fill="${theme.secondaryText}">PROFILE // @${escapeXml(config.profile.username)}</text>
  </g>
  ${decoBlocks.join("\n  ")}

  <!-- 5x7 Pixel Name + Light Sweep -->
  ${namePixels.join("\n  ")}
  <g clip-path="url(#nameSweepClip)" class="sweep-layer">
    <rect class="sweep-bar" x="${nameStartX}" y="${nameStartY - 20}" width="150" height="160" fill="url(#sweepGrad)"/>
  </g>

  <!-- Role & Location Info -->
  <line x1="446" y1="252" x2="1224" y2="252" stroke="${theme.border}" stroke-width="1.2"/>
  <g class="hw12">
    <rect x="446" y="274" width="12" height="12" rx="2.5" fill="${theme.pixels[3]}"/>
    <text x="468" y="285" font-size="22" font-weight="700" fill="${theme.primaryText}">${escapeXml(config.profile.role)}</text>

    <!-- Pixel Pin Marker -->
    <rect x="446" y="314" width="12" height="12" rx="3" fill="${theme.surface}" stroke="${theme.pixels[2]}" stroke-width="1.5"/>
    <rect x="450" y="318" width="4" height="4" rx="1" fill="${theme.pixels[3]}"/>
    <text x="468" y="325" font-size="15" font-weight="400" fill="${theme.secondaryText}">${escapeXml(config.profile.location)}</text>

    <!-- Pixel Contribution Activity Strip -->
    <rect x="446" y="354" width="778" height="24" rx="6" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>
    <text x="460" y="370" font-size="11.5" font-weight="700" fill="${theme.secondaryText}">STATUS:</text>
    <text x="518" y="370" font-size="11.5" font-weight="400" fill="${theme.primaryText}">${escapeXml(config.profile.currentFocus)}</text>
    ${renderCardHeaderCornerDots(theme, 1170, 362, 4)}
  </g>
`;

  return wrapSvg({
    width,
    height,
    title: `${config.profile.displayName} — ${config.profile.role}`,
    theme,
    extraCss: `${waveCss}\n${sweepCss}`,
    body,
  });
}

// Card 2: About Me Terminal Git Log (1280 x 316)
async function buildAboutCard(config, theme) {
  const width = 1280;
  const height = 316;
  const { cycleSeconds, buildEndPercent, holdEndPercent, clearEndPercent } =
    config.animation;
  const waveCss = buildWaveKeyframes({
    prefix: "ab",
    count: 10,
    cycleSeconds,
    buildEndPercent,
    holdEndPercent,
    clearEndPercent,
    fromTransform: "translateX(-8px)",
    endTransform: "translateX(0px)",
  });

  const commits = config.aboutCommits;
  const startY = 98;
  const rowStep = 52;

  const branchLines = `
    <line class="ab0" x1="76" y1="88" x2="76" y2="${startY + (commits.length - 1) * rowStep}" stroke="${theme.pixels[3]}" stroke-width="2.5" stroke-linecap="round"/>
    <path class="ab2" d="M76 ${startY + rowStep} C 98 ${startY + rowStep}, 98 ${startY + rowStep * 2}, 76 ${startY + rowStep * 2}" fill="none" stroke="${theme.pixels[2]}" stroke-width="2" stroke-dasharray="4 3"/>
  `;

  const commitRows = commits
    .map((commit, idx) => {
      const y = startY + idx * rowStep;
      const wave = 1 + idx * 2;
      const isHead = Boolean(commit.branch);
      const dotFill = isHead ? theme.pixels[3] : theme.pixels[2];
      const badgeWidth = isHead ? 118 : 0;

      return `
      <g class="ab${wave}">
        <rect x="68" y="${y - 8}" width="16" height="16" rx="4" fill="${theme.background}" stroke="${dotFill}" stroke-width="2"/>
        <rect x="72" y="${y - 4}" width="8" height="8" rx="2" fill="${dotFill}"/>

        <rect x="108" y="${y - 11}" width="72" height="22" rx="5" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>
        <text x="116" y="${y + 4}" font-size="12" font-weight="700" fill="${theme.pixels[3]}">${escapeXml(commit.hash)}</text>

        ${
          isHead
            ? `<rect x="190" y="${y - 11}" width="${badgeWidth}" height="22" rx="5" fill="${theme.pixels[3]}"/>
               <text x="199" y="${y + 4}" font-size="11.5" font-weight="700" fill="#FBF3EC">${escapeXml(commit.branch)}</text>`
            : ""
        }

        <text x="${isHead ? 190 + badgeWidth + 14 : 192}" y="${y + 4}" font-size="14" font-weight="${isHead ? "700" : "400"}" fill="${theme.primaryText}">${escapeXml(commit.message)}</text>
        <text x="1224" y="${y + 4}" font-size="12" font-weight="400" text-anchor="end" fill="${theme.secondaryText}">${escapeXml(commit.date)}</text>
      </g>`;
    })
    .join("\n  ");

  const body = `
  <!-- Terminal Title Bar -->
  <rect x="24" y="20" width="1232" height="36" rx="8" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>
  <rect x="40" y="33" width="10" height="10" rx="2.5" fill="${theme.pixels[3]}"/>
  <rect x="56" y="33" width="10" height="10" rx="2.5" fill="${theme.pixels[2]}"/>
  <rect x="72" y="33" width="10" height="10" rx="2.5" fill="${theme.pixels[1]}"/>
  <text x="98" y="42" font-size="12.5" font-weight="700" fill="${theme.secondaryText}">02 // ABOUT ME — git log --graph --oneline -n 4</text>
  ${renderCardHeaderCornerDots(theme, 1200, 34, 4)}

  ${branchLines}
  ${commitRows}
`;

  return wrapSvg({
    width,
    height,
    title: "About Me — Developer Git Log",
    theme,
    extraCss: waveCss,
    body,
  });
}

// Card 3: Tech Stack (1280 x 336, 8 tiles per row x 2 rows)
async function buildStackCard(config, theme, themeName) {
  const width = 1280;
  const height = 336;
  const isDark = themeName === "dark";
  const { cycleSeconds, buildEndPercent, holdEndPercent, clearEndPercent } =
    config.animation;
  const items = config.techStack;
  const flipCss = buildWaveKeyframes({
    prefix: "st",
    count: items.length,
    cycleSeconds,
    buildEndPercent,
    holdEndPercent,
    clearEndPercent,
    useFlip: true,
  });

  const cols = 8;
  const startX = 36;
  const startY = 78;
  const tileW = 140;
  const tileH = 108;
  const gapX = 12;
  const gapY = 14;

  const tiles = items
    .map((tech, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = startX + col * (tileW + gapX);
      const y = startY + row * (tileH + gapY);
      const icon = getIconData(tech.icon, isDark, theme.pixels[3]);

      return `
      <g class="st${idx}">
        <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="12" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1.2"/>
        <rect x="${x + 12}" y="${y + 10}" width="6" height="6" rx="1.5" fill="${theme.pixels[(idx % 4) + 1]}"/>
        <g transform="translate(${x + tileW / 2 - 17}, ${y + 22}) scale(1.42)">
          <path d="${icon.path}" fill="${icon.color}"/>
        </g>
        <text x="${x + tileW / 2}" y="${y + 88}" font-size="12" font-weight="700" text-anchor="middle" fill="${theme.primaryText}">${escapeXml(tech.name)}</text>
      </g>`;
    })
    .join("\n  ");

  const body = `
  <text x="36" y="46" font-size="13.5" font-weight="700" fill="${theme.secondaryText}">03 // TECH STACK — ${items.length} CORE TECHNOLOGIES</text>
  ${renderCardHeaderCornerDots(theme, 1200, 36, 4)}
  ${tiles}
`;

  return wrapSvg({
    width,
    height,
    title: "Technology Stack",
    theme,
    extraCss: flipCss,
    body,
  });
}

// Card 4: GitHub Statistics (628 x 320, half-width stacked square towers with log scaling)
async function buildStatsCard(config, github, theme) {
  const width = 628;
  const height = 320;
  const { cycleSeconds, buildEndPercent, holdEndPercent, clearEndPercent } =
    config.animation;
  const maxBlocks = 10;

  const waveCss = buildWaveKeyframes({
    prefix: "gs",
    count: maxBlocks + 2,
    cycleSeconds,
    buildEndPercent,
    holdEndPercent,
    clearEndPercent,
    fromTransform: "scale(0.65)",
    endTransform: "scale(0.85)",
  });

  const statsList = [
    { label: "Commits", value: github.stats.commits },
    { label: "PRs", value: github.stats.pullRequests },
    { label: "Issues", value: github.stats.issues },
    { label: "Stars", value: github.stats.stars },
    { label: "Repos", value: github.stats.publicRepos },
  ];

  // Logarithmic scaling mapped cleanly to 1..10 stacked squares
  const baselineY = 258;
  const blockW = 48;
  const blockH = 14;
  const blockGap = 4;
  const colSpacing = 112;
  const firstColX = 66;

  const towers = statsList
    .map((stat, colIdx) => {
      const val = Math.max(0, Number(stat.value || 0));
      const logBlocks =
        val === 0
          ? 1
          : Math.min(maxBlocks, Math.max(1, Math.round(Math.log10(val + 1) * 3.1)));
      const colX = firstColX + colIdx * colSpacing;
      const blocks = [];

      for (let b = 0; b < maxBlocks; b += 1) {
        const py = baselineY - (b + 1) * (blockH + blockGap);
        if (b < logBlocks) {
          const shadeIdx = Math.min(4, Math.floor((b / maxBlocks) * 5));
          blocks.push(
            `<rect class="gs${b}" x="${colX}" y="${py}" width="${blockW}" height="${blockH}" rx="3" fill="${theme.pixels[shadeIdx]}"/>`
          );
        } else {
          blocks.push(
            `<rect x="${colX}" y="${py}" width="${blockW}" height="${blockH}" rx="3" fill="${theme.surface}" opacity="0.55"/>`
          );
        }
      }

      const valueY = baselineY - logBlocks * (blockH + blockGap) - 8;
      return `
      <g>
        ${blocks.join("\n        ")}
        <text class="gs${logBlocks}" x="${colX + blockW / 2}" y="${valueY}" font-size="13" font-weight="700" text-anchor="middle" fill="${theme.primaryText}">${formatNumber(val)}</text>
        <text x="${colX + blockW / 2}" y="284" font-size="12" font-weight="700" text-anchor="middle" fill="${theme.secondaryText}">${escapeXml(stat.label)}</text>
      </g>`;
    })
    .join("\n  ");

  const body = `
  <text x="28" y="42" font-size="13.5" font-weight="700" fill="${theme.secondaryText}">04 // GITHUB STATISTICS</text>
  ${github.isSample ? renderSampleBadge(theme, 508, 25) : renderCardHeaderCornerDots(theme, 558, 32, 4)}
  ${towers}
`;

  return wrapSvg({
    width,
    height,
    title: "GitHub Statistics",
    theme,
    extraCss: waveCss,
    body,
  });
}

// Card 5: Most Used Languages (628 x 320, half-width 10x10 grid = 1% each)
async function buildLanguagesCard(config, github, theme) {
  const width = 628;
  const height = 320;
  const { cycleSeconds, buildEndPercent, holdEndPercent, clearEndPercent } =
    config.animation;

  const waveCss = buildWaveKeyframes({
    prefix: "lg",
    count: 16,
    cycleSeconds,
    buildEndPercent,
    holdEndPercent,
    clearEndPercent,
    fromTransform: "scale(0.55)",
    endTransform: "scale(0.85)",
  });

  const langs = (github.languages || []).slice(0, 5);
  const langColors = [
    theme.pixels[4],
    theme.pixels[3],
    theme.pixels[2],
    theme.pixels[1],
    theme.pixels[0],
  ];

  // Expand percentages to exact 100 cells
  const cellAssignments = [];
  langs.forEach((lang, idx) => {
    const count = Math.max(0, Math.round(lang.percentage || 0));
    for (let k = 0; k < count && cellAssignments.length < 100; k += 1) {
      cellAssignments.push(langColors[idx % langColors.length]);
    }
  });
  while (cellAssignments.length < 100) {
    cellAssignments.push(theme.surface);
  }

  const gridStartX = 34;
  const gridStartY = 74;
  const step = 21;
  const cellSize = 17;

  const gridCells = cellAssignments
    .map((fill, i) => {
      const col = i % 10;
      const row = Math.floor(i / 10);
      const wave = Math.min(15, Math.floor((i / 100) * 15));
      return `<rect class="lg${wave}" x="${gridStartX + col * step}" y="${gridStartY + row * step}" width="${cellSize}" height="${cellSize}" rx="3.5" fill="${fill}" stroke="${theme.border}" stroke-width="0.6"/>`;
    })
    .join("\n  ");

  const legendStartX = 286;
  const legendStartY = 92;
  const legendStepY = 38;

  const legendItems = langs
    .map((lang, idx) => {
      const y = legendStartY + idx * legendStepY;
      const swatch = langColors[idx % langColors.length];
      return `
      <g class="lg${Math.min(15, 4 + idx * 2)}">
        <rect x="${legendStartX}" y="${y - 12}" width="16" height="16" rx="4" fill="${swatch}" stroke="${theme.border}" stroke-width="0.8"/>
        <text x="${legendStartX + 26}" y="${y + 1}" font-size="13.5" font-weight="700" fill="${theme.primaryText}">${escapeXml(lang.name)}</text>
        <text x="592" y="${y + 1}" font-size="13.5" font-weight="700" text-anchor="end" fill="${theme.secondaryText}">${lang.percentage}%</text>
        <rect x="${legendStartX}" y="${y + 8}" width="306" height="4" rx="2" fill="${theme.surface}"/>
        <rect x="${legendStartX}" y="${y + 8}" width="${Math.max(4, Math.round((306 * lang.percentage) / 100))}" height="4" rx="2" fill="${swatch}"/>
      </g>`;
    })
    .join("\n  ");

  const body = `
  <text x="28" y="42" font-size="13.5" font-weight="700" fill="${theme.secondaryText}">05 // MOST USED LANGUAGES</text>
  ${github.isSample ? renderSampleBadge(theme, 508, 25) : renderCardHeaderCornerDots(theme, 558, 32, 4)}
  ${gridCells}
  ${legendItems}
`;

  return wrapSvg({
    width,
    height,
    title: "Most Used Languages",
    theme,
    extraCss: waveCss,
    body,
  });
}

// Card 6: Contribution Streak (1280 x 320, full calendar + longest streak highlight)
async function buildStreakCard(config, github, theme) {
  const width = 1280;
  const height = 320;
  const { cycleSeconds, buildEndPercent, holdEndPercent, clearEndPercent } =
    config.animation;

  const waveCss = buildWaveKeyframes({
    prefix: "sk",
    count: 18,
    cycleSeconds,
    buildEndPercent,
    holdEndPercent,
    clearEndPercent,
    fromTransform: "scale(0.55)",
    endTransform: "scale(0.85)",
  });

  const weeks = (github.calendar?.weeks || []).slice(-53);
  const longest = github.calendar?.longestStreak || {
    length: 0,
    startDate: null,
    endDate: null,
  };
  const current = github.calendar?.currentStreak || {
    length: 0,
    startDate: null,
    endDate: null,
  };
  const totalContribs = github.calendar?.totalContributions || 0;

  const levelToColor = (level, inLongestStreak) => {
    if (inLongestStreak) return theme.pixels[4];
    switch (level) {
      case "FIRST_QUARTILE":
        return theme.pixels[1];
      case "SECOND_QUARTILE":
        return theme.pixels[2];
      case "THIRD_QUARTILE":
        return theme.pixels[3];
      case "FOURTH_QUARTILE":
        return theme.pixels[4];
      default:
        return theme.pixels[0];
    }
  };

  // Top 3 streak summary boxes
  const summaryBoxes = [
    {
      label: "Total Contributions",
      value: formatNumber(totalContribs),
      sub: "Past 12 months",
      highlight: false,
      x: 36,
    },
    {
      label: "Current Streak",
      value: `${current.length} days`,
      sub:
        current.startDate && current.endDate
          ? `${formatDateShort(current.startDate)} - ${formatDateShort(current.endDate)}`
          : "No active run yet",
      highlight: false,
      x: 448,
    },
    {
      label: "Longest Streak",
      value: `${longest.length} days`,
      sub:
        longest.startDate && longest.endDate
          ? `${formatDateShort(longest.startDate)} - ${formatDateShort(longest.endDate)}`
          : "—",
      highlight: true,
      x: 860,
    },
  ]
    .map(
      (box, i) => `
    <g class="sk${i * 2}">
      <rect x="${box.x}" y="66" width="384" height="72" rx="10" fill="${theme.surface}" stroke="${box.highlight ? theme.pixels[3] : theme.border}" stroke-width="${box.highlight ? "1.6" : "1.1"}"/>
      <text x="${box.x + 16}" y="90" font-size="11.5" font-weight="700" fill="${theme.secondaryText}">${escapeXml(box.label.toUpperCase())}</text>
      <text x="${box.x + 16}" y="120" font-size="22" font-weight="700" fill="${box.highlight ? theme.pixels[3] : theme.primaryText}">${escapeXml(box.value)}</text>
      <text x="${box.x + 368}" y="118" font-size="11" font-weight="400" text-anchor="end" fill="${theme.secondaryText}">${escapeXml(box.sub)}</text>
    </g>`
    )
    .join("\n  ");

  // Full contribution calendar grid aligned edge-to-edge with summary boxes (x=36..1244)
  const calStartX = 36;
  const calStartY = 160;
  const dayStep = 19;
  const daySize = 15;
  const weekStep =
    weeks.length > 1 ? (1244 - calStartX - daySize) / (weeks.length - 1) : 22.8;
  const calCells = [];

  weeks.forEach((week, wIdx) => {
    const wave = Math.min(17, Math.floor((wIdx / Math.max(1, weeks.length)) * 17));
    (week.contributionDays || []).forEach((day, dIdx) => {
      const inLongest =
        Boolean(longest.startDate && longest.endDate) &&
        day.date >= longest.startDate &&
        day.date <= longest.endDate &&
        day.contributionCount > 0;
      const fill = levelToColor(day.contributionLevel, inLongest);
      const px = (calStartX + wIdx * weekStep).toFixed(1);
      const py = calStartY + dIdx * dayStep;
      calCells.push(
        `<rect class="sk${wave}" x="${px}" y="${py}" width="${daySize}" height="${daySize}" rx="3" fill="${fill}"${
          inLongest
            ? ` stroke="${theme.primaryText}" stroke-width="1.2"`
            : ""
        }/>`
      );
    });
  });

  const body = `
  <text x="36" y="42" font-size="13.5" font-weight="700" fill="${theme.secondaryText}">06 // CONTRIBUTION STREAK</text>
  ${github.isSample ? renderSampleBadge(theme, 1152, 24) : renderCardHeaderCornerDots(theme, 1200, 32, 4)}
  ${summaryBoxes}
  ${calCells.join("\n  ")}
`;

  return wrapSvg({
    width,
    height,
    title: "Contribution Streak Calendar",
    theme,
    extraCss: waveCss,
    body,
  });
}

// Card 7a: Projects Heading Card (1280 x 96)
async function buildProjectsHeaderCard(config, theme) {
  const width = 1280;
  const height = 96;
  const { cycleSeconds, buildEndPercent, holdEndPercent, clearEndPercent } =
    config.animation;
  const waveCss = buildWaveKeyframes({
    prefix: "ph",
    count: 6,
    cycleSeconds,
    buildEndPercent,
    holdEndPercent,
    clearEndPercent,
    fromTransform: "translateY(4px)",
    endTransform: "translateY(0)",
  });

  const body = `
  <g class="ph1">
    <rect x="28" y="31" width="12" height="34" rx="3" fill="${theme.pixels[3]}"/>
    <text x="54" y="47" font-size="12" font-weight="700" fill="${theme.secondaryText}">07 // FEATURED PROJECTS</text>
    <text x="54" y="70" font-size="20" font-weight="700" fill="${theme.primaryText}">Built &amp; shipped repositories</text>
  </g>
  ${renderCardHeaderCornerDots(theme, 1196, 44, 5)}
`;

  return wrapSvg({
    width,
    height,
    title: "Featured Projects",
    theme,
    extraCss: waveCss,
    body,
  });
}

// Card 7b: Individual Project Card (628 x 244, clickable 49% half-width)
async function buildProjectCard(project, index, config, theme) {
  const width = 628;
  const height = 244;
  const { cycleSeconds, buildEndPercent, holdEndPercent, clearEndPercent } =
    config.animation;
  const waveCss = buildWaveKeyframes({
    prefix: "pj",
    count: 8,
    cycleSeconds,
    buildEndPercent,
    holdEndPercent,
    clearEndPercent,
    fromTransform: "translateY(6px)",
    endTransform: "translateY(0)",
  });

  const descLines = wrapLines(project.description, 56).slice(0, 3);
  const pixelArt = [];
  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 4; c += 1) {
      const shadeIdx = (index + r + c) % 4;
      if ((r + c + index) % 2 === 0) {
        pixelArt.push(
          `<rect class="pj${(r + c) % 6}" x="${542 + c * 15}" y="${28 + r * 15}" width="11" height="11" rx="2.5" fill="${theme.pixels[shadeIdx + 1]}"/>`
        );
      }
    }
  }

  let chipX = 28;
  const chips = (project.tags || []).slice(0, 3).map((tag, tIdx) => {
    const w = Math.max(66, tag.length * 8.4 + 22);
    const chip = `<g class="pj${4 + tIdx}">
      <rect x="${chipX}" y="190" width="${w}" height="28" rx="6" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>
      <text x="${chipX + w / 2}" y="208" font-size="11.5" font-weight="700" text-anchor="middle" fill="${theme.primaryText}">${escapeXml(tag)}</text>
    </g>`;
    chipX += w + 10;
    return chip;
  });

  const langColor =
    project.language === "TypeScript" ? theme.pixels[3] : theme.pixels[2];

  const body = `
  ${pixelArt.join("\n  ")}
  <g class="pj1">
    <rect x="28" y="32" width="10" height="22" rx="2.5" fill="${theme.pixels[3]}"/>
    <text x="48" y="49" font-size="20" font-weight="700" fill="${theme.primaryText}">${escapeXml(project.name)}</text>
    <text x="48" y="72" font-size="11.5" font-weight="400" fill="${theme.secondaryText}">github.com/${escapeXml(config.profile.username)}/${escapeXml(project.repo)}</text>
  </g>

  <g class="pj2">
    ${descLines
      .map(
        (line, lIdx) =>
          `<text x="28" y="${108 + lIdx * 22}" font-size="13.5" font-weight="400" fill="${theme.secondaryText}">${escapeXml(line)}</text>`
      )
      .join("\n    ")}
  </g>

  ${chips.join("\n  ")}

  <g class="pj6">
    <rect x="498" y="196" width="10" height="10" rx="2.5" fill="${langColor}"/>
    <text x="515" y="205" font-size="12" font-weight="700" fill="${theme.primaryText}">${escapeXml(project.language)}</text>
    <text x="598" y="205" font-size="14" font-weight="700" text-anchor="end" fill="${theme.pixels[3]}">↗</text>
  </g>
`;

  return wrapSvg({
    width,
    height,
    title: `${project.name} — ${project.language}`,
    theme,
    extraCss: waveCss,
    body,
  });
}

// Card 8: Individual Social Button Card (300 x 124)
async function buildSocialCard(social, index, config, theme, themeName) {
  const width = 300;
  const height = 124;
  const isDark = themeName === "dark";
  const { cycleSeconds, buildEndPercent, holdEndPercent, clearEndPercent } =
    config.animation;
  const waveCss = buildWaveKeyframes({
    prefix: "sc",
    count: 6,
    cycleSeconds,
    buildEndPercent,
    holdEndPercent,
    clearEndPercent,
    fromTransform: "scale(0.92)",
    endTransform: "scale(0.96)",
  });

  const icon = getIconData(social.icon, isDark, theme.pixels[3]);

  const body = `
  <g class="sc0">
    <rect x="20" y="26" width="52" height="52" rx="12" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1.2"/>
    <g transform="translate(34, 40) scale(1)">
      <path d="${icon.path}" fill="${icon.color}"/>
    </g>
  </g>
  <g class="sc1">
    <text x="88" y="48" font-size="16" font-weight="700" fill="${theme.primaryText}">${escapeXml(social.label)}</text>
    <text x="88" y="70" font-size="11.5" font-weight="400" fill="${theme.secondaryText}">${escapeXml(social.handle)}</text>
  </g>
  <g class="sc2">
    <rect x="20" y="96" width="260" height="6" rx="3" fill="${theme.surface}"/>
    <rect x="20" y="96" width="120" height="6" rx="3" fill="${theme.pixels[3]}"/>
  </g>
  <g class="sc3">
    ${renderCardHeaderCornerDots(theme, 236, 28, 3)}
  </g>
`;

  return wrapSvg({
    width,
    height,
    title: `${social.label} — ${social.handle}`,
    theme,
    extraCss: waveCss,
    body,
  });
}

// Card 9: Footer Terminal Git Push Animation (1280 x 148)
async function buildFooterCard(config, theme) {
  const width = 1280;
  const height = 148;
  const { cycleSeconds, buildEndPercent, holdEndPercent, clearEndPercent } =
    config.animation;
  const blocksCount = 36;

  const blockCss = [];
  for (let i = 0; i < blocksCount; i += 1) {
    const start = Number(((i / blocksCount) * (buildEndPercent - 3)).toFixed(2));
    const end = Number(Math.min(buildEndPercent, start + 3).toFixed(2));
    blockCss.push(`
@keyframes pb${i} {
  0%, ${start}% { opacity: 0.18; transform: scale(0.85); }
  ${end}%, ${holdEndPercent}% { opacity: 1; transform: scale(1); }
  ${clearEndPercent}%, 100% { opacity: 0.18; transform: scale(0.85); }
}
.pb${i} {
  animation: pb${i} ${cycleSeconds}s ease-out infinite;
  transform-box: fill-box;
  transform-origin: center;
}`);
  }

  const doneCss = `
@keyframes pushDone {
  0%, ${buildEndPercent}% { opacity: 0; transform: translateY(4px); }
  ${buildEndPercent + 3}%, ${holdEndPercent}% { opacity: 1; transform: translateY(0); }
  ${clearEndPercent}%, 100% { opacity: 0; }
}
.push-done {
  animation: pushDone ${cycleSeconds}s ease-out infinite;
}`;

  const progressBlocks = [];
  for (let i = 0; i < blocksCount; i += 1) {
    const shade = theme.pixels[Math.min(4, Math.floor((i / blocksCount) * 4) + 1)];
    progressBlocks.push(
      `<rect class="pb${i}" x="${36 + i * 32}" y="72" width="24" height="16" rx="3.5" fill="${shade}"/>`
    );
  }

  const body = `
  <rect x="24" y="20" width="1232" height="34" rx="8" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>
  <text x="42" y="42" font-size="13.5" font-weight="700" fill="${theme.pixels[3]}">$</text>
  <text x="60" y="42" font-size="13.5" font-weight="700" fill="${theme.primaryText}">${escapeXml(config.footer.command)}</text>
  ${renderCardHeaderCornerDots(theme, 1200, 34, 4)}

  ${progressBlocks.join("\n  ")}

  <text class="push-done" x="1244" y="85" font-size="13.5" font-weight="700" text-anchor="end" fill="${theme.pixels[3]}">100%</text>
  <text class="push-done" x="36" y="120" font-size="14" font-weight="700" fill="${theme.primaryText}">${escapeXml(config.footer.completionMessage)}</text>
  <text x="1244" y="120" font-size="12" font-weight="400" text-anchor="end" fill="${theme.secondaryText}">Built with Node.js + Native SVG</text>
`;

  return wrapSvg({
    width,
    height,
    title: "Terminal Git Push Status",
    theme,
    extraCss: `${blockCss.join("\n")}\n${doneCss}`,
    body,
  });
}

function buildPicture(baseName, alt, widthAttr) {
  return `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${baseName}-dark.svg"><source media="(prefers-color-scheme: light)" srcset="profile/cards/${baseName}-light.svg"><img alt="${escapeXml(alt)}" src="profile/cards/${baseName}-light.svg" width="${widthAttr}"></picture>`;
}

function generateReadme(config) {
  const projectTags = config.projects.map(
    (p) =>
      `<a href="${escapeXml(p.url)}">${buildPicture(`project-${p.id}`, `${p.name} — ${p.description}`, "49%")}</a>`
  );
  const projectRows = [];
  for (let i = 0; i < projectTags.length; i += 2) {
    const pair = projectTags.slice(i, i + 2).join(" ");
    projectRows.push(`<p align="center">\n  ${pair}\n</p>`);
  }

  const socialLinks = config.socials
    .map(
      (s) =>
        `<a href="${escapeXml(s.url)}">${buildPicture(`social-${s.id}`, `${s.label} — ${s.handle}`, "23%")}</a>`
    )
    .join(" ");

  return `<p align="center">
  ${buildPicture("header", `${config.profile.displayName} — ${config.profile.role} in ${config.profile.location}`, "100%")}
</p>

<p align="center">
  ${buildPicture("about", "About Me — Chronological Git commit log", "100%")}
</p>

<p align="center">
  ${buildPicture("stack", "Technology Stack — 16 technologies", "100%")}
</p>

<p align="center">
  ${buildPicture("stats", "GitHub Statistics", "49%")} ${buildPicture("languages", "Most Used Languages 10x10 grid", "49%")}
</p>

<p align="center">
  ${buildPicture("streak", "GitHub Contribution Streak calendar", "100%")}
</p>

<p align="center">
  ${buildPicture("projects-header", "Featured Projects heading", "100%")}
</p>

${projectRows.join("\n\n")}

<p align="center">
  ${socialLinks}
</p>

<p align="center">
  ${buildPicture("footer", "Git push origin main terminal footer", "100%")}
</p>
`;
}

async function main() {
  const config = JSON.parse(readFileSync(CONFIG_PATH, "utf8"));
  const github = JSON.parse(readFileSync(DATA_PATH, "utf8"));

  mkdirSync(CARDS_DIR, { recursive: true });
  for (const file of readdirSync(CARDS_DIR)) {
    if (file.endsWith(".svg")) {
      unlinkSync(resolve(CARDS_DIR, file));
    }
  }

  const portraitAsset = await loadPortraitDataUri(config.profile.portraitPath);

  const generatedFiles = [];

  for (const themeName of ["light", "dark"]) {
    const theme = config.themes[themeName];
    const tasks = [
      ["header", () => buildHeaderCard(config, theme, themeName, portraitAsset)],
      ["about", () => buildAboutCard(config, theme)],
      ["stack", () => buildStackCard(config, theme, themeName)],
      ["stats", () => buildStatsCard(config, github, theme)],
      ["languages", () => buildLanguagesCard(config, github, theme)],
      ["streak", () => buildStreakCard(config, github, theme)],
      ["projects-header", () => buildProjectsHeaderCard(config, theme)],
      ...config.projects.map((proj, idx) => [
        `project-${proj.id}`,
        () => buildProjectCard(proj, idx, config, theme),
      ]),
      ...config.socials.map((soc, idx) => [
        `social-${soc.id}`,
        () => buildSocialCard(soc, idx, config, theme, themeName),
      ]),
      ["footer", () => buildFooterCard(config, theme)],
    ];

    for (const [baseName, builder] of tasks) {
      const svg = await builder();
      const outPath = resolve(CARDS_DIR, `${baseName}-${themeName}.svg`);
      writeFileSync(outPath, svg, "utf8");
      generatedFiles.push(`${baseName}-${themeName}.svg`);
    }
  }

  const readmeContent = generateReadme(config);
  writeFileSync(README_PATH, readmeContent, "utf8");

  console.log(
    `Generated ${generatedFiles.length} SVG cards in profile/cards/ and updated README.md.`
  );
}

main().catch((error) => {
  console.error("Failed to render profile cards:", error);
  process.exit(1);
});
