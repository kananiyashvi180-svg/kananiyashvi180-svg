import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

async function loadJson(relPath) {
  const fullPath = path.join(ROOT_DIR, relPath);
  const raw = await fs.readFile(fullPath, 'utf8');
  return JSON.parse(raw);
}

/**
 * Lightweight strict XML structure checker for generated SVGs.
 * Strips XML declaration, comments, and CDATA sections before checking balanced tags
 * and raw unescaped ampersands.
 */
function checkSvgXmlBalance(svgContent, fileLabel) {
  const errors = [];

  const withoutDecl = svgContent.replace(/^\s*<\?xml[\s\S]*?\?>\s*/i, '').trim();

  if (!withoutDecl.startsWith('<svg')) {
    errors.push(`${fileLabel}: Does not start with <svg`);
  }
  if (!withoutDecl.endsWith('</svg>')) {
    errors.push(`${fileLabel}: Does not end with </svg>`);
  }

  // Extract CDATA blocks so we can inspect markup outside CSS cleanly
  const withoutCdata = withoutDecl
    .replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, '')
    .replace(/<!--[\s\S]*?-->/g, '');

  // Check unescaped ampersands outside CDATA
  const badAmpMatch = withoutCdata.match(/&(?!amp;|lt;|gt;|quot;|apos;|#\d+;|#x[0-9a-fA-F]+;)/);
  if (badAmpMatch) {
    errors.push(`${fileLabel}: Found unescaped '&' outside CDATA: "${badAmpMatch[0]}"`);
  }

  // Balanced tag check
  const tagRegex = /<\/?([A-Za-z_][A-Za-z0-9:._-]*)(?:\s[^<>]*?)?\s*(\/?)>/g;
  const stack = [];
  let match;
  while ((match = tagRegex.exec(withoutCdata)) !== null) {
    const full = match[0];
    const tagName = match[1];
    const selfClosing = match[2] === '/';

    if (full.startsWith('</')) {
      const top = stack.pop();
      if (top !== tagName) {
        errors.push(`${fileLabel}: Mismatched closing tag </${tagName}> (expected </${top ?? 'none'}>)`);
        break;
      }
    } else if (!selfClosing) {
      stack.push(tagName);
    }
  }

  if (stack.length > 0 && errors.length === 0) {
    errors.push(`${fileLabel}: Unclosed XML tag(s): ${stack.join(', ')}`);
  }

  return errors;
}

async function validateSvgFile(relPath, config) {
  const errors = [];
  const fullPath = path.join(ROOT_DIR, relPath);

  let content;
  try {
    content = await fs.readFile(fullPath, 'utf8');
  } catch (err) {
    return [`Missing or unreadable SVG file: ${relPath} (${err.message})`];
  }

  errors.push(...checkSvgXmlBalance(content, relPath));

  if (!content.includes('xmlns="http://www.w3.org/2000/svg"')) {
    errors.push(`${relPath}: Missing SVG namespace`);
  }
  if (!/\bwidth="\d+"/.test(content) || !/\bheight="\d+"/.test(content) || !/\bviewBox="0 0 \d+ \d+"/.test(content)) {
    errors.push(`${relPath}: Missing numeric width, height, or viewBox`);
  }
  if (!/<title>[\s\S]+?<\/title>/.test(content)) {
    errors.push(`${relPath}: Missing non-empty <title> element`);
  }

  // Embedded JetBrains Mono WOFF2 subset requirement
  const woff2Count = (content.match(/data:font\/woff2;base64,[A-Za-z0-9+/=]+/g) || []).length;
  if (woff2Count < 1) {
    errors.push(`${relPath}: Missing embedded base64 WOFF2 JetBrains Mono font`);
  }

  // Animation and reduced-motion requirements
  if (!content.includes('@keyframes')) {
    errors.push(`${relPath}: Missing CSS @keyframes animation`);
  }
  const cycleSeconds = Number(config.animation?.cycleSeconds ?? 12);
  if (cycleSeconds < 10 || cycleSeconds > 14) {
    errors.push(`${relPath}: animation.cycleSeconds (${cycleSeconds}s) must be between 10 and 14`);
  }
  if (!content.includes(`${cycleSeconds}s`)) {
    errors.push(`${relPath}: Expected cycle duration ${cycleSeconds}s in animation declarations`);
  }
  if (!/@media\s*\(prefers-reduced-motion:\s*reduce\)/.test(content)) {
    errors.push(`${relPath}: Missing @media (prefers-reduced-motion: reduce) rule`);
  }

  // Forbidden patterns inside SVGs
  if (/<script\b/i.test(content)) {
    errors.push(`${relPath}: Contains forbidden <script> tag`);
  }
  if (/:hover\b/i.test(content)) {
    errors.push(`${relPath}: Contains forbidden :hover CSS rule inside SVG`);
  }
  if (/javascript:/i.test(content)) {
    errors.push(`${relPath}: Contains forbidden javascript: reference`);
  }
  if (/\b(?:href|xlink:href)\s*=\s*["']https?:\/\//i.test(content)) {
    errors.push(`${relPath}: Contains forbidden external HTTP(S) reference inside SVG`);
  }

  return errors;
}

async function validateReadme(readmeContent, expectedCardStems, config) {
  const errors = [];

  // Verify every expected card has a <picture> block with dark, light, img, non-empty alt
  const pictureMatches = [...readmeContent.matchAll(/<picture>([\s\S]*?)<\/picture>/g)];
  if (pictureMatches.length < expectedCardStems.length) {
    errors.push(`README.md: Found ${pictureMatches.length} <picture> blocks, expected at least ${expectedCardStems.length}`);
  }

  const referencedPaths = new Set();

  for (let i = 0; i < pictureMatches.length; i++) {
    const block = pictureMatches[i][1];
    const darkSource = block.match(/<source[^>]*media="\(prefers-color-scheme:\s*dark\)"[^>]*srcset="([^"]+)"/);
    const lightSource = block.match(/<source[^>]*media="\(prefers-color-scheme:\s*light\)"[^>]*srcset="([^"]+)"/);
    const imgMatch = block.match(/<img\b([^>]*)>/);

    if (!darkSource) {
      errors.push(`README.md <picture> #${i + 1}: Missing dark prefers-color-scheme <source>`);
    } else {
      referencedPaths.add(darkSource[1]);
    }

    if (!lightSource) {
      errors.push(`README.md <picture> #${i + 1}: Missing light prefers-color-scheme <source>`);
    } else {
      referencedPaths.add(lightSource[1]);
    }

    if (!imgMatch) {
      errors.push(`README.md <picture> #${i + 1}: Missing fallback <img> tag`);
    } else {
      const attrs = imgMatch[1];
      const src = attrs.match(/\bsrc="([^"]+)"/);
      const alt = attrs.match(/\balt="([^"]*)"/);
      if (!src) {
        errors.push(`README.md <picture> #${i + 1}: Missing <img> src attribute`);
      } else {
        referencedPaths.add(src[1]);
      }
      if (!alt || alt[1].trim().length === 0) {
        errors.push(`README.md <picture> #${i + 1}: Missing or empty <img> alt attribute`);
      }
    }
  }

  for (const stem of expectedCardStems) {
    const lightRef = `profile/cards/${stem}-light.svg`;
    const darkRef = `profile/cards/${stem}-dark.svg`;
    if (!referencedPaths.has(lightRef)) {
      errors.push(`README.md: Missing reference to ${lightRef}`);
    }
    if (!referencedPaths.has(darkRef)) {
      errors.push(`README.md: Missing reference to ${darkRef}`);
    }
  }

  // Verify every referenced file exists
  for (const ref of referencedPaths) {
    const full = path.join(ROOT_DIR, ref);
    try {
      await fs.access(full);
    } catch {
      errors.push(`README.md: Referenced image file does not exist: ${ref}`);
    }
  }

  // Verify clickable links around projects and socials
  for (const project of config.projects) {
    const cardPath = `profile/cards/project-${project.id}-light.svg`;
    const linkPattern = new RegExp(
      `<a\\s+href="${project.url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>[\\s\\S]*?${cardPath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[\\s\\S]*?<\\/a>`
    );
    if (!linkPattern.test(readmeContent)) {
      errors.push(`README.md: Project card ${project.id} is not wrapped in clickable link to ${project.url}`);
    }
  }

  for (const social of config.socials) {
    const cardPath = `profile/cards/social-${social.id}-light.svg`;
    const linkPattern = new RegExp(
      `<a\\s+href="${social.url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>[\\s\\S]*?${cardPath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[\\s\\S]*?<\\/a>`
    );
    if (!linkPattern.test(readmeContent)) {
      errors.push(`README.md: Social card ${social.id} is not wrapped in clickable link to ${social.url}`);
    }
  }

  return errors;
}

async function main() {
  const config = await loadJson('profile/config.json');
  const github = await loadJson('profile/data/github.json');
  const readmeContent = await fs.readFile(path.join(ROOT_DIR, 'README.md'), 'utf8');

  const stems = [
    'header',
    'about',
    'stack',
    'stats',
    'languages',
    'streak',
    'projects-header',
    ...config.projects.map((p) => `project-${p.id}`),
    ...config.socials.map((s) => `social-${s.id}`),
    'footer',
  ];

  const allErrors = [];

  for (const stem of stems) {
    for (const mode of ['light', 'dark']) {
      const relPath = `profile/cards/${stem}-${mode}.svg`;
      const errs = await validateSvgFile(relPath, config);
      allErrors.push(...errs);
    }
  }

  allErrors.push(...(await validateReadme(readmeContent, stems, config)));

  // Check sample data labeling rule
  if (github.isSample) {
    for (const stem of ['stats', 'languages', 'streak']) {
      for (const mode of ['light', 'dark']) {
        const svg = await fs.readFile(path.join(ROOT_DIR, `profile/cards/${stem}-${mode}.svg`), 'utf8');
        if (!svg.includes('Sample Data')) {
          allErrors.push(`profile/cards/${stem}-${mode}.svg: Sample data active but missing "Sample Data" label`);
        }
      }
    }
  }

  if (allErrors.length > 0) {
    console.error(`Validation failed with ${allErrors.length} error(s):`);
    for (const err of allErrors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log(
    `Validation passed: ${stems.length * 2} SVGs verified (` +
      `${github.isSample ? 'Sample Data mode' : 'Live GitHub data'}), ` +
      `${config.projects.length} project links, ${config.socials.length} social links.`
  );
}

main().catch((err) => {
  console.error(`Validation crashed: ${err?.stack || err?.message}`);
  process.exit(1);
});
