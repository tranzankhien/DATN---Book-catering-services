// Tải đúng 72 ảnh món ăn + 3 ảnh minh chứng đang dùng trong images.json lên Vercel Blob,
// tự động cập nhật images.json, sinh lại V34 migration chứa URL Vercel Blob,
// đồng thời xuất infra/seed/update-blob-urls.sql (dùng nếu Railway đã chạy V34 trước đó).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SOURCE_ROOT = path.resolve(__dirname, '../..');
const BACKEND_DIR = path.join(SOURCE_ROOT, 'backend');
const IMAGES_JSON_PATH = path.join(__dirname, 'images.json');
const UPDATE_SQL_PATH = path.join(__dirname, 'update-blob-urls.sql');

function loadToken() {
  if (process.env.BLOB_READ_WRITE_TOKEN && process.env.BLOB_READ_WRITE_TOKEN.trim()) {
    return process.env.BLOB_READ_WRITE_TOKEN.trim();
  }
  const envPath = path.join(SOURCE_ROOT, '.env');
  if (existsSync(envPath)) {
    const lines = readFileSync(envPath, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      const m = line.match(/^\s*BLOB_READ_WRITE_TOKEN\s*=\s*(.+?)\s*$/);
      if (m && m[1]) {
        return m[1].replace(/^['"]|['"]$/g, '').trim();
      }
    }
  }
  return '';
}

function contentTypeFor(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.png') return 'image/png';
  if (ext === '.webp') return 'image/webp';
  if (ext === '.gif') return 'image/gif';
  return 'image/jpeg';
}

async function putBlob(token, blobPath, localFilePath) {
  const ct = contentTypeFor(localFilePath);
  const body = readFileSync(localFilePath);
  const res = await fetch(`https://blob.vercel-storage.com/${blobPath}`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      'x-api-version': '13',
      'Content-Type': ct,
      'x-content-type': ct,
      'x-add-random-suffix': '0',
    },
    body,
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Upload thất bại (${blobPath}) HTTP ${res.status}: ${text}`);
  }
  const json = JSON.parse(text);
  if (!json.url) {
    throw new Error(`Phản hồi Vercel Blob thiếu trường url cho ${blobPath}: ${text}`);
  }
  return json.url;
}

function resolveLocalUpload(urlOrRelPath, fallbackFolder, fallbackPrefix) {
  if (!urlOrRelPath.startsWith('http')) {
    const rel = urlOrRelPath.replace(/^\/+/, '');
    const candidate = path.join(BACKEND_DIR, rel);
    if (existsSync(candidate)) return { localPath: candidate, fileName: path.basename(candidate), oldRelPath: '/' + rel.replace(/\\/g, '/') };
  }
  const folder = path.join(BACKEND_DIR, 'uploads', fallbackFolder);
  for (const ext of ['.jpg', '.jpeg', '.png', '.webp']) {
    const candidate = path.join(folder, `${fallbackPrefix}${ext}`);
    if (existsSync(candidate)) {
      return {
        localPath: candidate,
        fileName: `${fallbackPrefix}${ext}`,
        oldRelPath: `/uploads/${fallbackFolder}/${fallbackPrefix}${ext}`,
      };
    }
  }
  throw new Error(`Không tìm thấy tệp ảnh cục bộ cho ${fallbackFolder}/${fallbackPrefix}`);
}

async function main() {
  const token = loadToken();
  if (!token) {
    console.error('Thiếu BLOB_READ_WRITE_TOKEN. Hãy đặt biến môi trường $env:BLOB_READ_WRITE_TOKEN="vercel_blob_rw_..." hoặc khai báo trong source_code/.env.');
    process.exit(1);
  }

  const images = JSON.parse(readFileSync(IMAGES_JSON_PATH, 'utf8'));
  const sqlLines = ['-- Cập nhật URL ảnh món ăn, thực đơn và minh chứng sang Vercel Blob'];
  let uploadedCount = 0;

  for (const [key, entry] of Object.entries(images)) {
    if (key === '_evidence') continue;
    const { localPath, fileName, oldRelPath } = resolveLocalUpload(entry.url || '', 'dishes', key);
    const blobUrl = await putBlob(token, `dishes/${fileName}`, localPath);
    const prevUrl = entry.url;
    entry.url = blobUrl;
    uploadedCount++;
    console.log(`[${uploadedCount}/75] ${key} -> ${blobUrl}`);
    sqlLines.push(`UPDATE dishes SET image_url = '${blobUrl}' WHERE code = '${key}' OR image_url IN ('${oldRelPath}', '${prevUrl}');`);
    sqlLines.push(`UPDATE menus SET image_url = '${blobUrl}' WHERE image_url IN ('${oldRelPath}', '${prevUrl}');`);
  }

  if (images._evidence) {
    for (const [evKey, evVal] of Object.entries(images._evidence)) {
      const { localPath, fileName, oldRelPath } = resolveLocalUpload(evVal || '', 'evidence', evKey);
      const blobUrl = await putBlob(token, `evidence/${fileName}`, localPath);
      const prevUrl = evVal;
      images._evidence[evKey] = blobUrl;
      uploadedCount++;
      console.log(`[${uploadedCount}/75] ${evKey} -> ${blobUrl}`);
      sqlLines.push(`UPDATE stock_adjustments SET evidence_image_url = '${blobUrl}' WHERE evidence_image_url IN ('${oldRelPath}', '${prevUrl}');`);
    }
  }

  writeFileSync(IMAGES_JSON_PATH, JSON.stringify(images, null, 2) + '\n', 'utf8');
  writeFileSync(UPDATE_SQL_PATH, sqlLines.join('\n') + '\n', 'utf8');
  console.log(`Đã cập nhật ${IMAGES_JSON_PATH} và tạo ${UPDATE_SQL_PATH}.`);

  console.log('Đang sinh lại V34 migration với URL Vercel Blob...');
  execFileSync(process.execPath, [path.join(__dirname, 'build-seed.mjs')], { stdio: 'inherit' });
  console.log('Hoàn tất đồng bộ 75 ảnh lên Vercel Blob và cập nhật V34 migration.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
