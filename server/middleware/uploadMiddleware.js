import multer from 'multer';
import { ApiError } from '../utils/ApiError.js';

export const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const isJpegBuffer = (buf) =>
  buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;

const isPngBuffer = (buf) =>
  buf.length >= 8 &&
  buf[0] === 0x89 &&
  buf[1] === 0x50 &&
  buf[2] === 0x4e &&
  buf[3] === 0x47 &&
  buf[4] === 0x0d &&
  buf[5] === 0x0a &&
  buf[6] === 0x1a &&
  buf[7] === 0x0a;

const isWebpBuffer = (buf) =>
  buf.length >= 12 &&
  buf.toString('ascii', 0, 4) === 'RIFF' &&
  buf.toString('ascii', 8, 12) === 'WEBP';

export const detectImageMimeFromBytes = (buffer) => {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    return null;
  }
  if (isJpegBuffer(buffer)) return 'image/jpeg';
  if (isPngBuffer(buffer)) return 'image/png';
  if (isWebpBuffer(buffer)) return 'image/webp';
  return null;
};

const createImageUploadMiddleware = ({ fieldName, reqKey }) => {
  const uploader = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: MAX_AVATAR_BYTES,
      files: 1,
    },
    fileFilter: (_req, file, cb) => {
      if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
        return cb(new ApiError(400, 'Only JPEG, PNG, and WebP images are allowed.'));
      }
      return cb(null, true);
    },
  }).single(fieldName);

  return (req, res, next) => {
    uploader(req, res, (err) => {
      if (err) {
        return next(err);
      }

      if (!req.file) {
        return next(new ApiError(400, 'Please select an image file to upload.'));
      }

      const detectedMime = detectImageMimeFromBytes(req.file.buffer);
      if (!detectedMime || !ALLOWED_MIME_TYPES.has(detectedMime)) {
        return next(
          new ApiError(
            400,
            'Invalid image file content. Upload a genuine JPEG, PNG, or WebP image.',
          ),
        );
      }

      if (detectedMime !== req.file.mimetype) {
        return next(
          new ApiError(
            400,
            'File content does not match the declared image format.',
          ),
        );
      }

      req[reqKey] = {
        buffer: req.file.buffer,
        mimeType: detectedMime,
        size: req.file.size,
      };

      return next();
    });
  };
};

export const uploadAvatarMiddleware = createImageUploadMiddleware({
  fieldName: 'avatar',
  reqKey: 'avatarFile',
});

export const uploadBannerMiddleware = createImageUploadMiddleware({
  fieldName: 'banner',
  reqKey: 'bannerFile',
});

export const uploadOpportunityBannerMiddleware = createImageUploadMiddleware({
  fieldName: 'banner',
  reqKey: 'bannerFile',
});
