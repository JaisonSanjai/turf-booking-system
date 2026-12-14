import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');

const isServerless = Boolean(process.env.VERCEL);

if (!isServerless && !fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const mimeToExt = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const storage = isServerless
  ? multer.memoryStorage()
  : multer.diskStorage({
      destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
      filename: (_req, file, cb) => {
        const ext = mimeToExt[file.mimetype] || 'jpg';
        const stamp = new Date().toISOString().replace(/[-:T.Z]/g, '').slice(0, 14);
        const rand = crypto.randomBytes(4).toString('hex');
        cb(null, `turf-${stamp}-${rand}.${ext}`);
      },
    });

export const uploadTurfImage = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!mimeToExt[file.mimetype]) {
      return cb(new Error('Only JPG, PNG, and WEBP turf images are allowed.'));
    }
    cb(null, true);
  },
});

export function resolveUploadedImagePath(file) {
  if (!file) return null;
  if (file.filename) {
    return `assets/images/uploads/${file.filename}`;
  }
  if (file.buffer) {
    return `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
  }
  return null;
}
