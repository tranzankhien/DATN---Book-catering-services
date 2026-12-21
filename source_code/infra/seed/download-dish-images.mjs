// Tìm ảnh chính xác cho từng món ăn tiếng Việt từ kết quả tìm kiếm hình ảnh, chấm điểm khớp tên món,
// tải về backend/uploads/dishes/DISH-xxx.<ext> (chống lỗi chặn hotlink 403) và ghi images.json.
import { mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { DISHES } from './catalog.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DISH_UPLOAD_DIR = path.resolve(__dirname, '../../backend/uploads/dishes');
const EVIDENCE_UPLOAD_DIR = path.resolve(__dirname, '../../backend/uploads/evidence');
mkdirSync(DISH_UPLOAD_DIR, { recursive: true });
mkdirSync(EVIDENCE_UPLOAD_DIR, { recursive: true });

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const sleep = ms => new Promise(r => setTimeout(r, ms));

const STOP_WORDS = new Set(['mon', 'set', 'dia', 'kem', 'nau', 'xao', 'hap', 'chien', 'nuong', 'voi', 'kieu', 'va']);

function norm(s) {
  return (s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function decodeHtml(s) {
  return (s || '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function detectExt(buf) {
  if (!buf || buf.length < 16) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return '.jpg';
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return '.png';
  if (
    buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 &&
    buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50
  ) return '.webp';
  return null;
}

async function searchBingImages(query) {
  const url = 'https://www.bing.com/images/search?q=' + encodeURIComponent(query) + '&form=HDRSC2&first=1';
  const res = await fetch(url, {
    headers: { 'User-Agent': UA, 'Accept-Language': 'vi-VN,vi;q=0.9,en;q=0.6' },
  });
  if (!res.ok) return [];
  const html = await res.text();
  const blocks = [...html.matchAll(/class="iusc"[^>]*m="([^"]+)"/g)];
  const items = [];
  for (const b of blocks) {
    try {
      const meta = JSON.parse(decodeHtml(b[1]));
      if (meta?.murl) {
        items.push({
          murl: meta.murl,
          turl: meta.turl || '',
          title: meta.t || '',
          desc: meta.desc || '',
          purl: meta.purl || '',
        });
      }
    } catch {
      // ignore malformed block
    }
  }
  return items;
}

function scoreCandidate(cand, dishName) {
  const nameTokens = norm(dishName).split(' ').filter(w => w.length >= 2 && !STOP_WORDS.has(w));
  const hay = norm(`${cand.title} ${cand.desc} ${cand.purl} ${cand.murl}`);
  let score = 0;
  for (const tok of nameTokens) {
    if (hay.includes(tok)) score += 3;
  }
  const fullPhrase = norm(dishName);
  if (hay.includes(fullPhrase)) score += 8;
  const bad = /(logo|icon|banner|avatar|menu-gia|bang-gia|voucher|flyer|poster|vector|clipart|tiktok)/i;
  if (bad.test(cand.murl) || bad.test(cand.title)) score -= 12;
  const goodDomains = /(dienmayxanh|bachhoaxanh|cookpad|cookbeo|yummyday|beptruong|cet\.edu|vinpearl|mia\.vn|pasgo|eva\.vn|afamily|vnexpress|24h\.com|digifood|nauco|trongdong)/i;
  if (goodDomains.test(cand.murl) || goodDomains.test(cand.purl)) score += 4;
  return score;
}

async function fetchImageBuffer(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 7000);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: {
        'User-Agent': UA,
        Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
      },
    });
    if (!res.ok) return null;
    const ab = await res.arrayBuffer();
    const buf = Buffer.from(ab);
    if (buf.length < 12 * 1024 || buf.length > 4.5 * 1024 * 1024) return null;
    const ext = detectExt(buf);
    if (!ext) return null;
    return { buf, ext };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

const outPath = new URL('./images.json', import.meta.url);
const out = {};
const seenHashes = new Set();
const seenUrls = new Set();

for (const d of DISHES) {
  const [code, name, , , , , query] = d;
  const candidates = await searchBingImages(query);
  candidates.sort((a, b) => scoreCandidate(b, name) - scoreCandidate(a, name));

  let saved = null;
  for (const cand of candidates.slice(0, 10)) {
    if (seenUrls.has(cand.murl)) continue;
    let dl = await fetchImageBuffer(cand.murl);
    let usedUrl = cand.murl;
    if (!dl && cand.turl) {
      const hiThumb = cand.turl + (cand.turl.includes('?') ? '&w=800&qlt=90' : '?w=800&qlt=90');
      dl = await fetchImageBuffer(hiThumb);
      usedUrl = hiThumb;
    }
    if (!dl) continue;
    const hash = createHash('sha256').update(dl.buf).digest('hex');
    if (seenHashes.has(hash)) continue;

    seenHashes.add(hash);
    seenUrls.add(cand.murl);
    const fileName = `${code}${dl.ext}`;
    writeFileSync(path.join(DISH_UPLOAD_DIR, fileName), dl.buf);
    saved = {
      name,
      url: `/uploads/dishes/${fileName}`,
      sourceUrl: usedUrl,
      matchedTitle: cand.title,
      sizeKb: Math.round(dl.buf.length / 1024),
    };
    break;
  }

  if (!saved) {
    console.log(`  ERR ${code} ${name}: KHÔNG TẢI ĐƯỢC ẢNH!`);
  } else {
    out[code] = saved;
    console.log(`${code} | ${name} -> [${saved.sizeKb}KB] ${saved.matchedTitle}`);
  }
  await sleep(350);
}

// Tải thêm 3 ảnh minh chứng hao hụt kho thực tế (rau dập úa, trứng vỡ, hoa quả hỏng)
const EVIDENCE_QUERIES = [
  ['spoilage-rau-hong', 'rau xanh bị héo úa dập nát trong kho'],
  ['spoilage-trung-vo', 'trứng gà bị vỡ dập khi vận chuyển'],
  ['spoilage-hoa-qua-dap', 'hoa quả trái cây bị dập hỏng'],
];
out._evidence = {};
for (const [key, q] of EVIDENCE_QUERIES) {
  const cands = await searchBingImages(q);
  for (const c of cands.slice(0, 8)) {
    const dl = (await fetchImageBuffer(c.murl)) || (c.turl ? await fetchImageBuffer(c.turl + '&w=800') : null);
    if (!dl) continue;
    const fileName = `${key}${dl.ext}`;
    writeFileSync(path.join(EVIDENCE_UPLOAD_DIR, fileName), dl.buf);
    out._evidence[key] = `/uploads/evidence/${fileName}`;
    console.log(`EVIDENCE ${key} -> ${out._evidence[key]} (${Math.round(dl.buf.length / 1024)}KB)`);
    break;
  }
  await sleep(350);
}

writeFileSync(outPath, JSON.stringify(out, null, 2), 'utf8');
const dishCount = DISHES.filter(d => Boolean(out[d[0]])).length;
console.log(`Hoàn tất tải ảnh: ${dishCount}/${DISHES.length} món có ảnh riêng biệt.`);
