import { Router } from "express";
import { authenticate, requireRole } from "../../middleware/auth";
import { PORTAL_ROLES } from "@chefotrack/shared-types";
import { catalog, customers } from "./customers.routes";
import { publicQuotations, quotations } from "./quotations.routes";
import { workOrders } from "./workorders.routes";
import { creditNotes, invoices } from "./invoices.routes";
import { payments, refunds } from "./payments.routes";
import { businessReports } from "./reports.routes";
import { businessSettings } from "./settings.routes";
import { mailContacts } from "./recipients";

/* Quotation & Billing, mounted at /api/v1/business. Signed-in portal users
   only (owner, admins, supervisors, accountants, managers); each route checks
   its own permission. The customer's quotation link lives at /api/v1/public. */
const business = Router();
business.use(authenticate, requireRole(...PORTAL_ROLES));
// The reports router owns /overview, /reports and /customers/:id/statement, so it goes before /customers.
business.use("/", businessReports);
business.use("/", businessSettings);
business.use("/mail-contacts", mailContacts);
business.use("/customers", customers);
business.use("/catalog", catalog);
business.use("/quotations", quotations);
business.use("/work-orders", workOrders);
business.use("/invoices", invoices);
business.use("/credit-notes", creditNotes);
business.use("/payments", payments);
business.use("/refunds", refunds);

export default business;

export const publicRoutes = Router();
publicRoutes.use("/quotations", publicQuotations);
