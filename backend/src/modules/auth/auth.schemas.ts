import { z } from "zod";

export const password = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128)
  .refine((p) => /[A-Za-z]/.test(p) && /\d/.test(p), "Password must contain a letter and a number");

const phone = z
  .string()
  .trim()
  .transform((s) => s.replace(/[\s-]/g, ""))
  .refine((s) => /^\+?\d{10,15}$/.test(s), "Enter a valid phone number");

/**
 * Sign-up asks the owner as little as possible: name, mobile, e-mail, company
 * name and one password. Company e-mail and phone default to the owner's own,
 * the confirm-password box is optional (the web form shows the password
 * instead), and address, industry and working hours can be filled in later.
 */
export const registerSchema = z
  .object({
    companyName: z.string().trim().min(2).max(120),
    companyEmail: z.string().trim().toLowerCase().email().optional(),
    companyPhone: phone.optional(),
    ownerName: z.string().trim().min(2).max(80),
    ownerEmail: z.string().trim().toLowerCase().email(),
    ownerPhone: phone,
    password,
    confirmPassword: z.string().optional(),
    address: z.string().trim().max(240).default(""),
    city: z.string().trim().max(80).default(""),
    state: z.string().trim().max(80).default(""),
    pin: z.string().trim().max(12).default(""),
    industry: z.string().trim().max(80).default(""),
    timezone: z.string().trim().default("Asia/Kolkata"),
    shiftStart: z.string().regex(/^\d{2}:\d{2}$/).default("09:30"),
    shiftEnd: z.string().regex(/^\d{2}:\d{2}$/).default("18:30"),
  })
  .refine((d) => d.confirmPassword === undefined || d.password === d.confirmPassword, { message: "Passwords do not match", path: ["confirmPassword"] })
  .refine((d) => { try { Intl.DateTimeFormat("en", { timeZone: d.timezone }); return true; } catch { return false; } }, {
    message: "Unknown time zone",
    path: ["timezone"],
  })
  .transform((d) => ({ ...d, companyEmail: d.companyEmail ?? d.ownerEmail, companyPhone: d.companyPhone ?? d.ownerPhone }));

export const loginSchema = z.object({
  /** e-mail, mobile number, or employee ID (then companyCode is needed). */
  identifier: z.string().trim().min(1).max(120),
  password: z.string().min(1).max(128),
  companyCode: z.string().trim().toUpperCase().optional(),
  platform: z.enum(["web", "android"]).default("web"),
  deviceId: z.string().max(128).optional(),
  device: z
    .object({
      manufacturer: z.string().max(60).optional(),
      model: z.string().max(60).optional(),
      osVersion: z.string().max(30).optional(),
      appVersion: z.string().max(30).optional(),
    })
    .optional(),
});

export const refreshSchema = z.object({ refreshToken: z.string().optional() });
export const emailSchema = z.object({ email: z.string().trim().toLowerCase().email() });
export const tokenSchema = z.object({ token: z.string().min(10) });
export const resetSchema = z
  .object({ token: z.string().min(10), password, confirmPassword: z.string() })
  .refine((d) => d.password === d.confirmPassword, { message: "Passwords do not match", path: ["confirmPassword"] });
export const changePasswordSchema = z.object({ currentPassword: z.string().min(1), newPassword: password });
export const codeSchema = z.object({ code: z.string().trim().regex(/^\d{4}$/, "Enter the 4-digit code") });
export const otpVerifySchema = emailSchema.merge(codeSchema);
