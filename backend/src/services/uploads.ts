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
export async function storeImage(buf: Buffer, folder: "logos" | "employees" | "business"): Promise<string> {
  if (!configured) throw new AppError(503, "UPLOADS_NOT_CONFIGURED", "Image uploads are not configured on this server.");
  return new Promise((resolve, reject) => {
    const s = cloudinary.uploader.upload_stream(
      { folder: `${env.CLOUDINARY_FOLDER}/${folder}`, resource_type: "image", transformation: [{ width: 600, height: 600, crop: "limit" }] },
      (err, res) => (err || !res ? reject(err ?? new Error("upload failed")) : resolve(res.secure_url)),
    );
    s.end(buf);
  });
}

const DOC_TYPES = [
  ...IMAGE_TYPES,
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

/** In-memory upload for SOP attachments: PDF, Word or images, 10 MB. */
export const docUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (DOC_TYPES.includes(file.mimetype)) cb(null, true);
    else cb(badRequest("Only PDF, Word, PNG, JPEG or WebP files are accepted."));
  },
});

export const uploadsEnabled = () => configured;

/** Upload a document; returns its HTTPS URL. */
export async function storeDocument(buf: Buffer, folder: "sops" | "tasks" | "business", filename: string): Promise<string> {
  if (!configured) throw new AppError(503, "UPLOADS_DISABLED", "File uploads are not configured on this server.");
  const base = filename.replace(/\.[^.]+$/, "").replace(/[^A-Za-z0-9_-]+/g, "-").slice(0, 60) || "file";
  return new Promise((resolve, reject) => {
    const s = cloudinary.uploader.upload_stream(
      { folder: `${env.CLOUDINARY_FOLDER}/${folder}`, resource_type: "auto", public_id: `${base}-${Date.now()}`, use_filename: false },
      (err, res) => {
        if (res && !err) return resolve(res.secure_url);
        const code = (err as { http_code?: number } | undefined)?.http_code;
        // Cloudinary rejects broken or unsupported files with 4xx: that is the user's file, not a server fault.
        reject(code && code >= 400 && code < 500 ? badRequest(`The file could not be stored: ${err?.message ?? "rejected"}`) : (err ?? new Error("upload failed")));
      },
    );
    s.end(buf);
  });
}

/* ---------- tasks ---------- */
const TASK_FILE_TYPES = [
  ...DOC_TYPES,
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "text/plain",
  "text/csv",
  "image/heic",
];

/** Files the owner attaches to a task: documents, sheets, slides or photos, 15 MB each. */
export const taskFileUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (TASK_FILE_TYPES.includes(file.mimetype)) cb(null, true);
    else cb(badRequest("Attach a photo, PDF, Word, Excel, PowerPoint or text file."));
  },
});

/** Proof photos from the app: JPEG/PNG/WebP, up to 10 per request, 8 MB each (the app sends ~0.5 MB). */
export const proofUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 10 },
  fileFilter: (_req, file, cb) => {
    if (IMAGE_TYPES.includes(file.mimetype)) cb(null, true);
    else cb(badRequest("Proof must be photos (JPEG, PNG or WebP)."));
  },
});

/** Store a proof photo, kept large enough to read a label or a meter (longest side 1600 px). */
export async function storeProofPhoto(buf: Buffer): Promise<string> {
  if (!configured) throw new AppError(503, "UPLOADS_DISABLED", "Photo uploads are not configured on this server.");
  return new Promise((resolve, reject) => {
    const s = cloudinary.uploader.upload_stream(
      { folder: `${env.CLOUDINARY_FOLDER}/task-proof`, resource_type: "image", transformation: [{ width: 1600, height: 1600, crop: "limit", quality: "auto" }] },
      (err, res) => (err || !res ? reject(err ?? new Error("upload failed")) : resolve(res.secure_url)),
    );
    s.end(buf);
  });
}

/** True when a URL is a file this server stored (task attachments are passed back by URL). */
export const isStoredFileUrl = (url: string) =>
  configured && url.startsWith(`https://res.cloudinary.com/${env.CLOUDINARY_CLOUD_NAME}/`);

/** Docs media library: screenshots up to 8 MB, short videos up to 60 MB. ChefoTech admins only. */
export const docsMediaUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 60 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (IMAGE_TYPES.includes(file.mimetype) || ["video/mp4", "video/webm", "text/vtt"].includes(file.mimetype)) cb(null, true);
    else cb(badRequest("Use a PNG, JPEG or WebP image, an MP4 or WebM video, or a .vtt captions file."));
  },
});

/** Upload a docs screenshot, video or captions file at its own size (screenshots are not cropped). */
export async function storeDocsMedia(buf: Buffer, mimetype: string): Promise<string> {
  if (!configured) throw new AppError(503, "UPLOADS_NOT_CONFIGURED", "File uploads are not configured on this server.");
  const resource_type = mimetype.startsWith("video/") ? "video" : mimetype.startsWith("image/") ? "image" : "raw";
  return new Promise((resolve, reject) => {
    const s = cloudinary.uploader.upload_stream(
      {
        folder: `${env.CLOUDINARY_FOLDER}/docs`,
        resource_type,
        ...(resource_type === "image" ? { transformation: [{ width: 2400, crop: "limit" }] } : {}),
      },
      (err, res) => (err || !res ? reject(err ?? new Error("upload failed")) : resolve(res.secure_url)),
    );
    s.end(buf);
  });
}
