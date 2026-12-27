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
  // Street address for check-in/out points: auto = Google if the key above is set, else OpenStreetMap.
  GEOCODER: z.enum(["auto", "google", "osm", "off"]).default("auto"),
  /** "auto": snap routes to roads when GOOGLE_MAPS_API_KEY is set (needs Roads API + Routes API on that key). */
  ROAD_SNAP: z.enum(["auto", "off"]).default("auto"),
  FIREBASE_PROJECT_ID: z.string().optional().default(""),
  FIREBASE_CLIENT_EMAIL: z.string().optional().default(""),
  FIREBASE_PRIVATE_KEY: z.string().optional().default(""),
  JOBS_ENABLED: bool(true),
  /* Billing: one flat price per active employee per month, everything included. */
  BILLING_PRICE_PER_EMPLOYEE: z.coerce.number().min(0).default(99),
  /** Quotation & Billing module: flat price per company per month, charged by the day it is switched on. */
  BILLING_PRICE_BILLING_MODULE: z.coerce.number().min(0).default(299),
  /** GST added on top of the price, in percent. 0 = the price above is the final amount. */
  BILLING_GST_PERCENT: z.coerce.number().min(0).max(28).default(0),
  BILLING_FREE_TRIAL_DAYS: z.coerce.number().int().min(0).max(90).default(14),
  BILLING_DUE_DAYS: z.coerce.number().int().min(0).max(60).default(10),
  BILLING_SELLER_NAME: z.string().default("ChefoTech"),
  BILLING_SELLER_ADDRESS: z.string().default("Kanan Vihar Phase 2, KIIT Square, Bhubaneswar, Odisha"),
  BILLING_SELLER_PHONE: z.string().default("+91 99381 79834"),
  BILLING_SELLER_EMAIL: z.string().optional().default("chefoindia25@gmail.com"),
  BILLING_GSTIN: z.string().optional().default(""),
  BILLING_UPI_ID: z.string().optional().default(""),
  /** Online payments. "none" until a gateway account is set up; the screens show "coming soon". */
  PAYMENT_GATEWAY: z.enum(["none", "razorpay"]).default("none"),
  RAZORPAY_KEY_ID: z.string().optional().default(""),
  RAZORPAY_KEY_SECRET: z.string().optional().default(""),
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
