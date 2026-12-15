import { Types } from "mongoose";
import { env } from "../config/env";
import { logger } from "../config/logger";
import { EmployeeDevice } from "../models";

/* Firebase Cloud Messaging to the Android app. Without FIREBASE_* credentials it
   stays off and says so once; nothing pretends a push was delivered. */
type Messaging = { sendEachForMulticast: (m: unknown) => Promise<{ responses: { success: boolean; error?: { code?: string } }[] }> };
let messaging: Messaging | null | undefined;

function client(): Messaging | null {
  if (messaging !== undefined) return messaging;
  if (!env.FIREBASE_PROJECT_ID || !env.FIREBASE_CLIENT_EMAIL || !env.FIREBASE_PRIVATE_KEY) {
    logger.warn("Push notifications are off: FIREBASE_PROJECT_ID / FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY not set.");
    messaging = null;
    return null;
  }
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const admin = require("firebase-admin");
  const app = admin.initializeApp({
    credential: admin.credential.cert({
      projectId: env.FIREBASE_PROJECT_ID,
      clientEmail: env.FIREBASE_CLIENT_EMAIL,
      privateKey: env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"),
    }),
  });
  messaging = admin.messaging(app) as Messaging;
  return messaging;
}

export const pushEnabled = () => client() !== null;

/** Push to every registered device of the employees. Returns how many were accepted by FCM. */
export async function pushToEmployees(
  employeeIds: (Types.ObjectId | string)[],
  title: string,
  body: string,
  data: Record<string, string> = {},
): Promise<number> {
  const m = client();
  if (!m || !employeeIds.length) return 0;
  const devices = await EmployeeDevice.find({ employeeId: { $in: employeeIds }, revokedAt: null, fcmToken: { $ne: null } }, { fcmToken: 1 }).lean();
  const tokens = devices.map((d) => d.fcmToken!).filter(Boolean);
  if (!tokens.length) return 0;
  try {
    const r = await m.sendEachForMulticast({ tokens, notification: { title, body }, data, android: { priority: "high" } });
    const dead = r.responses
      .map((x, i) => (!x.success && /registration-token-not-registered|invalid-registration-token/.test(x.error?.code ?? "") ? tokens[i] : null))
      .filter(Boolean);
    if (dead.length) await EmployeeDevice.updateMany({ fcmToken: { $in: dead } }, { $set: { fcmToken: null } });
    return r.responses.filter((x) => x.success).length;
  } catch (e) {
    logger.error(`FCM send failed: ${(e as Error).message}`);
    return 0;
  }
}
