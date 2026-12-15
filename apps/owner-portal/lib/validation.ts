import { z } from "zod";

/* Client-side mirrors of the API's rules, so most mistakes are caught before a round trip.
   The server stays authoritative; its field errors are shown too. */

export const passwordSchema = z
  .string()
  .min(8, "At least 8 characters")
  .max(128)
  .refine((p) => /[A-Za-z]/.test(p) && /\d/.test(p), "Use at least one letter and one number");

export const phoneSchema = z
  .string()
  .trim()
  .refine((s) => /^\+?\d{10,15}$/.test(s.replace(/[\s-]/g, "")), "Enter a valid phone number (10–15 digits)");

export const optionalPhone = z
  .string()
  .trim()
  .refine((s) => s === "" || /^\+?\d{10,15}$/.test(s.replace(/[\s-]/g, "")), "Enter a valid phone number (10–15 digits)");

export const HHMM = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:mm");
export const DAY = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date");
