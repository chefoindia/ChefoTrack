import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import { env } from "../config/env";
import { AppError, badRequest } from "../utils/errors";

const configured = !!(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET);
if (configured) {
  cloudinary.config({ cloud_name: env.CLOUDINARY_CLOUD_NAME, api_key: env.CLOUDINARY_API_KEY, api_secret: env.CLOUDINARY_API_SECRET, secure: true });
}

const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];

/** In-memory upload, images only, 3 MB. */
export const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 3 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (IMAGE_TYPES.includes(file.mimetype)) cb(null, true);
    else cb(badRequest("Only PNG, JPEG or WebP images are accepted."));
  },
});

/** Upload an image buffer; returns its HTTPS URL. */
export async function storeImage(buf: Buffer, folder: "logos" | "employees"): Promise<string> {
  if (!configured) throw new AppError(503, "UPLOADS_NOT_CONFIGURED", "Image uploads are not configured on this server.");
  return new Promise((resolve, reject) => {
    const s = cloudinary.uploader.upload_stream(
      { folder: `${env.CLOUDINARY_FOLDER}/${folder}`, resource_type: "image", transformation: [{ width: 600, height: 600, crop: "limit" }] },
      (err, res) => (err || !res ? reject(err ?? new Error("upload failed")) : resolve(res.secure_url)),
    );
    s.end(buf);
  });
}
