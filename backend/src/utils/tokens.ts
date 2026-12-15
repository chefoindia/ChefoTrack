import crypto from "node:crypto";

export const randomToken = (bytes = 32) => crypto.randomBytes(bytes).toString("base64url");
/** Only the hash of a one-time token is stored, so a database leak cannot replay it. */
export const sha256 = (s: string) => crypto.createHash("sha256").update(s).digest("hex");
export const shortCode = (n = 6) =>
  Array.from(crypto.randomBytes(n), (b) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[b % 32]).join("");
