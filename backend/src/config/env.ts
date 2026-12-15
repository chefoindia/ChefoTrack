import "dotenv/config";
import { z } from "zod";

/* Every variable the API reads, validated once at boot. A missing required
   value stops the process with the variable's name instead of failing later. */
const bool = (d: boolean) =>
  z
    .string()
    .optional()
    .transform((v) => (v === undefined || v === "" ? d : ["1", "true", "yes"].includes(v.toLowerCase())));

const schema = z.object({
  PORT: z.coerce.number().default(5070),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  MONGODB_URI: z.string().min(1, "MONGODB_URI is required"),
  JWT_ACCESS_SECRET: z.string().min(32, "JWT_ACCESS_SECRET must be at least 32 characters"),
  JWT_REFRESH_SECRET: z.string().min(32, "JWT_REFRESH_SECRET must be at least 32 characters"),
  ACCESS_TOKEN_TTL: z.string().default("15m"),
  REFRESH_TOKEN_DAYS: z.coerce.number().default(30),
  CLIENT_URL: z.string().default("http://localhost:3060"),
  OWNER_PORTAL_URL: z.string().default("http://localhost:3060"),
  ALLOWED_ORIGINS: z.string().default("http://localhost:3060"),
  ANDROID_APP_ID: z.string().default("in.chefotech.chefotrack.field"),
  MAIL_ENABLED: bool(false),
  BREVO_API_KEY: z.string().optional().default(""),
  MAIL_FROM: z.string().default("ChefoTrack <no-reply@chefo.in>"),
  CLOUDINARY_CLOUD_NAME: z.string().optional().default(""),
  CLOUDINARY_API_KEY: z.string().optional().default(""),
  CLOUDINARY_API_SECRET: z.string().optional().default(""),
  CLOUDINARY_FOLDER: z.string().default("chefotrack"),
  GOOGLE_MAPS_API_KEY: z.string().optional().default(""),
  FIREBASE_PROJECT_ID: z.string().optional().default(""),
  FIREBASE_CLIENT_EMAIL: z.string().optional().default(""),
  FIREBASE_PRIVATE_KEY: z.string().optional().default(""),
  JOBS_ENABLED: bool(true),
  SEED_SUPERADMIN_EMAIL: z.string().optional().default(""),
  SEED_SUPERADMIN_PASSWORD: z.string().optional().default(""),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  // eslint-disable-next-line no-console
  console.error("Invalid environment:\n" + parsed.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`).join("\n"));
  process.exit(1);
}
export const env = parsed.data;
export const isProd = env.NODE_ENV === "production";
export const isTest = env.NODE_ENV === "test";
export const allowedOrigins = env.ALLOWED_ORIGINS.split(",").map((s) => s.trim()).filter(Boolean);
