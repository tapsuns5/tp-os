import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.join(__dirname, '..');
const blogsDir = path.join(rootDir, 'blogs');
const assetsDir = path.join(rootDir, 'public', 'blog-assets');

try {
  process.loadEnvFile(path.join(rootDir, '.env.local'));
} catch {
  // .env.local is optional
}

const apiUrl = (process.env.SCHEEME_API_URL || 'https://api.scheeme.io').replace(/\/$/, '');
const apiKey = process.env.SCHEEME_API_KEY;
const folderId = process.env.SCHEEME_FOLDER_ID;
const docsTag = process.env.SCHEEME_DOCS_TAG;
const PAGE_LIMIT = 100;
const MANAGED_MARKER = 'scheemeId:';

async function scheemeFetch(endpoint) {
  const res = await fetch(`${apiUrl}${endpoint}`, {
    headers: {
      Authorization: `Bearer ${apiKey}`,
      Accept: 'application/json',
    },
  });
  if (!res.ok) {
    throw new Error(`GET ${endpoint} → ${res.status} ${res.statusText}`);
  }
  return res.json();
}

async function listAllDocs() {
  const docs = [];
  let cursor = null;
  do {
    const params = new URLSearchParams({ limit: String(PAGE_LIMIT) });
    if (folderId) params.set('folderId', folderId);
    if (docsTag) params.set('tag', docsTag);
    if (cursor) params.set('cursor', cursor);
    const page = await scheemeFetch(`/v1/docs?${params}`);
    docs.push(...page.data);
    cursor = page.nextCursor;
  } while (cursor);
  return docs;
}

function slugify(title) {
  const slug = String(title || '')
    .toLowerCase()
    .trim()
    .replace(/['"]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || null;
}

function escapeFrontMatterValue(value) {
  return String(value ?? '').replace(/\s+/g, ' ').replace(/"/g, "'").trim();
}

// Scheeme doc mentions serialize as @[Title](slug|appUrl|iconUrl|) — convert to
// a normal markdown link, or plain text when the payload has no URL. Doc chips
// carry a relative /docs/{slug} app path — resolve it against the app host.
function stripScheemeMentions(markdown) {
  return markdown.replace(/@\[([^\]]*)\]\(([^)]*)\)/g, (match, title, payload) => {
    let url = payload.split('|').find(p => /^https?:\/\//.test(p));
    if (!url) {
      const rel = payload.split('|').find(p => p.startsWith('/docs/'));
      if (rel) url = `https://app.scheeme.io${rel}`;
    }
    return url ? `[${title}](${url})` : title;
  });
}

// Download a stored file via GET /v1/files/{filename} into public/blog-assets/
// (committed to the repo) and return the local path used in markup.
async function downloadFileAsset(filename, neededAssets) {
  neededAssets.add(filename);
  const localPath = path.join(assetsDir, filename);
  if (fs.existsSync(localPath)) {
    return `/blog-assets/${filename}`;
  }
  const res = await fetch(`${apiUrl}/v1/files/${encodeURIComponent(filename)}`, {
    headers: { Authorization: `Bearer ${apiKey}` },
  });
  if (!res.ok) {
    console.warn(`⚠️  Could not download ${filename} (${res.status}) — keeping original URL`);
    return null;
  }
  fs.mkdirSync(assetsDir, { recursive: true });
  fs.writeFileSync(localPath, Buffer.from(await res.arrayBuffer()));
  console.log(`Downloaded asset: ${filename}`);
  return `/blog-assets/${filename}`;
}

// Doc images/attachments serialize as signed api.scheeme.io/v1/files/{name}
// URLs (or legacy /files/, /api/files/, absolute app.scheeme.io URLs).
// Download via Bearer and point at the local copy.
async function resolveAssetUrls(markdown, neededAssets) {
  const re = /(!?\[[^\]]*\]\(\s*)(?:https?:\/\/[^\s)\/]+)?\/(?:api\/|v1\/)?files\/([^\s)?]+)(?:\?[^\s)]*)?\)/g;
  let out = markdown;
  for (const m of markdown.matchAll(re)) {
    const local = await downloadFileAsset(m[2], neededAssets);
    // On failure keep the original URL — signed URLs still work on their own;
    // bare /files/ paths get an absolute app-host fallback.
    const original = m[0].slice(m[1].length, -1);
    const resolved = local ?? (original.startsWith('http') ? original : `https://app.scheeme.io${original}`);
    out = out.replace(m[0], `${m[1]}${resolved})`);
  }
  return out;
}

async function resolveCoverUrl(coverImageUrl, neededAssets) {
  if (!coverImageUrl) return '';
  const fileMatch = coverImageUrl.match(/\/(?:api\/|v1\/)?files\/([^\s)?]+)/);
  if (fileMatch) {
    return (
      (await downloadFileAsset(fileMatch[1], neededAssets)) ??
      `https://app.scheeme.io/files/${fileMatch[1]}`
    );
  }
  return coverImageUrl;
}

// Drop downloaded assets no longer referenced by any synced post.
function pruneUnusedAssets(neededAssets) {
  if (!fs.existsSync(assetsDir)) return;
  for (const file of fs.readdirSync(assetsDir)) {
    if (!neededAssets.has(file)) {
      fs.unlinkSync(path.join(assetsDir, file));
      console.log(`Removed stale asset: ${file}`);
    }
  }
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

async function toMarkdownFile(doc, detail, neededAssets) {
  const tags = (doc.tags || []).map(t => `"${escapeFrontMatterValue(t.name)}"`).join(', ');
  const cover = await resolveCoverUrl(doc.coverImageUrl, neededAssets);
  const body = await resolveAssetUrls(
    stripScheemeMentions(detail.contentMarkdown || ''),
    neededAssets
  );
  const frontMatter = [
    '---',
    `title: "${escapeFrontMatterValue(doc.title)}"`,
    `date: "${formatDate(doc.createdAt)}"`,
    `excerpt: "${escapeFrontMatterValue(doc.excerpt)}"`,
    `tags: [${tags}]`,
    `cover: "${escapeFrontMatterValue(cover)}"`,
    `scheemeId: "${doc.id}"`,
    '---',
  ].join('\n');
  return `${frontMatter}\n\n${body.trim()}\n`;
}

function isScheemeManaged(content) {
  const match = content.match(/^---\s*\n([\s\S]*?)\n---/);
  return Boolean(match && match[1].includes(MANAGED_MARKER));
}

// Map scheemeId → slug for files already in blogs/, so a synced doc reuses its
// existing slug even if the title changes (stable URLs, no duplicate posts).
function existingManagedSlugs() {
  const map = new Map();
  for (const file of fs.readdirSync(blogsDir).filter(f => f.endsWith('.md'))) {
    const content = fs.readFileSync(path.join(blogsDir, file), 'utf8');
    const fm = content.match(/^---\s*\n([\s\S]*?)\n---/);
    const idMatch = fm && fm[1].match(/^scheemeId:\s*"?([^"\n]+)"?/m);
    if (idMatch) {
      map.set(idMatch[1], file.replace('.md', ''));
    }
  }
  return map;
}

function removeStalePosts(activeSlugs) {
  const files = fs.readdirSync(blogsDir).filter(f => f.endsWith('.md'));
  for (const file of files) {
    const filePath = path.join(blogsDir, file);
    const content = fs.readFileSync(filePath, 'utf8');
    if (isScheemeManaged(content) && !activeSlugs.has(file.replace('.md', ''))) {
      fs.unlinkSync(filePath);
      console.log(`Removed stale post: ${file}`);
    }
  }
}

async function syncBlogs() {
  const docs = await listAllDocs();
  console.log(`Fetched ${docs.length} doc(s) from ${apiUrl}`);

  const managedSlugs = existingManagedSlugs();
  const activeSlugs = new Set();
  const neededAssets = new Set();
  let written = 0;

  for (const doc of docs) {
    const baseSlug = managedSlugs.get(doc.id) || slugify(doc.title) || doc.slug || doc.id;
    let slug = baseSlug;
    let n = 2;
    while (activeSlugs.has(slug)) {
      slug = `${baseSlug}-${n++}`;
    }
    const filePath = path.join(blogsDir, `${slug}.md`);

    if (fs.existsSync(filePath) && !isScheemeManaged(fs.readFileSync(filePath, 'utf8'))) {
      console.warn(`⚠️  blogs/${slug}.md already exists and isn't Scheeme-managed — skipping "${doc.title}"`);
      continue;
    }

    const detail = await scheemeFetch(`/v1/docs/${encodeURIComponent(doc.id)}`);
    fs.writeFileSync(filePath, await toMarkdownFile(doc, detail, neededAssets));
    activeSlugs.add(slug);
    written++;
    console.log(`Synced: ${slug}.md`);
  }

  removeStalePosts(activeSlugs);
  pruneUnusedAssets(neededAssets);
  console.log(`\n✅ Synced ${written} Scheeme post(s) into blogs/`);
}

if (!apiKey) {
  console.log('SCHEEME_API_KEY not set — skipping Scheeme blog sync.');
  process.exit(0);
}

if (!fs.existsSync(blogsDir)) {
  fs.mkdirSync(blogsDir, { recursive: true });
}

try {
  await syncBlogs();
} catch (error) {
  console.warn(`⚠️  Scheeme sync failed: ${error.message}`);
  console.warn('Continuing build with existing blogs/*.md files.');
}
