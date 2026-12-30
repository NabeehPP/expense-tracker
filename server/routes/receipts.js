import { Router } from 'express';
import multer from 'multer';
import { cleanScan } from '../utils/gemini.js';
import { HttpError } from '../utils/validate.js';

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];

const upload = multer({
  storage: multer.memoryStorage(), // the photo is never written to disk
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, done) =>
    ALLOWED.includes(file.mimetype)
      ? done(null, true)
      : done(new HttpError(415, 'Upload a JPG, PNG or WebP image.')),
});

export default function receiptRoutes(readReceipt, limit) {
  const router = Router();

  router.post('/scan', upload.single('receipt'), limit, async (req, res) => {
    if (!req.file) throw new HttpError(400, 'Choose a receipt photo first.');
    res.json(cleanScan(await readReceipt(req.file)));
  });

  return router;
}
