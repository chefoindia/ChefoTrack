# Coverage: customers, quotations, work orders

Checked against the code on 2026-12-27. Evidence paths are relative to the repository root.

| Topic | Article (slug#anchor) | Status | Evidence |
|---|---|---|---|
| **Customers** | | | |
| Creating customers | customers/create-customers#add-a-customer | Available | `backend/src/modules/business/customers.routes.ts` (POST /), `apps/owner-portal/components/business/customer-form.tsx` |
| Editing customers | customers/create-customers#edit-a-customer | Available | customers.routes.ts (PATCH /:id); customer-form.tsx |
| Customer types | customers/create-customers#fields-explained | Available (label only: Business, Individual, Government, Other; no effect on figures) | `models/business.ts` customerSchema.type; customer-form.tsx Type select |
| Contacts | customers/create-customers#frequently-asked-questions | Partly available: one contact person, mobile and e-mail per customer, plus a contact person and phone per service location; no list of multiple contacts | customerSchema (contactPerson, phone, email), customerLocationSchema |
| Billing address | customers/create-customers#add-a-customer | Available (with "Use my location") | `components/business/bits.tsx` AddressFields; addressInput in `service.ts` |
| Service locations (multiple) | customers/create-customers#add-service-locations | Available (up to 100 per customer; ids kept on edit) | customers.routes.ts locationInput, PATCH keeps `_id`; customer-form.tsx |
| GSTIN validation and state | customers/create-customers#fields-explained, troubleshooting/customer-gstin-rejected | Available (format + check digit only, no GST portal lookup; state filled from GSTIN; mismatch warning) | `money.ts` isValidGstin, `service.ts` assertGstin, customers.routes.ts withGstState, customer-form.tsx |
| Customer history | customers/customer-history-and-statement#read-the-customer-page | Available (latest 100 quotations/work orders, 200 invoices/payments) | customers.routes.ts GET /:id; `app/(app)/business/customers/[id]/page.tsx` |
| Search | customers/customer-history-and-statement#find-a-customer | Available (name, contact, mobile, e-mail, GSTIN, city; Active/Inactive/All) | customers.routes.ts GET / ; customers/page.tsx |
| Customer-wise quotations / invoices | customers/customer-history-and-statement#read-the-customer-page | Available (tabs: Quotations, Work orders, Invoices, Payments) | customers/[id]/page.tsx |
| Outstanding balances | customers/customer-history-and-statement#fields-explained | Available (list column with `withBalance`; Outstanding/Overdue/Advance cards) | customers.routes.ts stats; customers/page.tsx |
| Customer statement (PDF / other formats) | customers/customer-history-and-statement#download-a-statement-of-account | Available (PDF, Excel, CSV; tab and API both need invoices.view or payments.view); not e-mailed from ChefoTrack | `reports.routes.ts` GET /customers/:id/statement |
| Deleting a customer | customers/create-customers#make-a-customer-inactive | Not in ChefoTrack (only Inactive) | no DELETE route in customers.routes.ts |
| **Quotations** | | | |
| What and why | quotations/understanding-quotations | Available | quotations.routes.ts; quotations/page.tsx |
| Create | quotations/create-quotation#step-by-step | Available | quotations.routes.ts POST /; `components/business/document-editor.tsx`; quotations/new/page.tsx |
| Selecting customer | quotations/create-quotation#step-by-step | Available (active customers; new customer from picker; service location or another address) | bits.tsx CustomerPicker; document-editor.tsx |
| Items: name, description, SAC/HSN, qty, unit, rate, GST rate | quotations/create-quotation#fields-explained | Available (qty up to 3 decimals; up to 300 lines; catalogue fill-in) | `service.ts` lineInput; `components/business/lines-editor.tsx` |
| Labour / material charges | quotations/create-quotation#step-by-step | Partly available: no dedicated labour/material fields; modelled as separate lines (catalogue categories Labour/Material exist for grouping); travel/transport as "Other charges" | lines-editor.tsx; models/business.ts categories default |
| Discounts | quotations/gst-discounts-and-totals#how-each-figure-is-worked-out | Available (line % or ₹; document % or ₹ shared before tax; charges not discounted) | `money.ts` computeDocument, allocate |
| Tax calculation and GST configuration | quotations/gst-discounts-and-totals#place-of-supply-and-the-gst-choice | Available (CGST+SGST / IGST / No GST from place of supply; reverse charge flag prints on invoices only) | money.ts taxOn; service.ts suggestTaxMode, buildCommercial, customerSnapshot |
| Totals and round off | quotations/gst-discounts-and-totals#example | Available (per-line half-up paisa rounding; total to nearest rupee) | money.ts computeDocument |
| Validity | quotations/create-quotation#fields-explained | Available (default from Billing settings, 15 days) | quotations.routes.ts compose(); models/business.ts defaults.quotationValidityDays |
| Terms | quotations/create-quotation#step-by-step | Available (terms, payment terms, notes; defaults from Billing settings) | document-editor.tsx; compose() |
| Save | quotations/create-quotation#step-by-step | Available (always Draft; number given on first save; local unsaved-draft restore) | quotations/new/page.tsx; lines-editor.tsx useLocalDraft |
| Send: e-mail | quotations/send-and-share-quotation#send-by-e-mail | Available (PDF attached + approval link button; delivery depends on server mail setup; status Sent even if not delivered) | quotations.routes.ts POST /:id/send; send-dialog.tsx |
| Send: link / WhatsApp | quotations/send-and-share-quotation#step-by-step | Available (link after sent/marked sent; WhatsApp opens wa.me with the link; link rotation exists in API only, not in UI) | POST /:id/share-link; send-dialog.tsx ShareLink |
| Mark as sent | quotations/send-and-share-quotation#step-by-step | Available (draft only) | POST /:id/mark-sent |
| Download PDF | quotations/send-and-share-quotation#view-or-download-the-pdf | Available | GET /:id/pdf; bits.tsx PdfButtons; public /:token/pdf |
| Approval by customer link | quotations/quotation-approval#the-customer-approves-on-the-link | Available (name + optional message; IP recorded; in-app notice) | publicQuotations POST /:token/respond; `app/q/[token]/page.tsx` |
| Approval recorded by staff | quotations/quotation-approval#record-an-approval-yourself | Available (method, approver name, time, note required for WhatsApp/verbal/other; also on drafts and expired) | POST /:id/approve; bits.tsx ApprovalDialog |
| Rejection | quotations/quotation-approval#record-a-rejection-yourself | Available (link Decline with reason; staff "Customer rejected", needs quotations.approve in portal and API) | POST /:id/reject; public respond |
| Expiry | quotations/quotation-approval#mark-a-quotation-expired-early | Available (automatic the day after Valid until, run when lists/detail/link are read; manual Mark expired) | service.ts expireQuotations; POST /:id/expire |
| Revising | quotations/revise-quotation | Available (-R2 numbering, change note, original kept) | POST /:id/revise; quotations/new/page.tsx ?revise= |
| Advance request | quotations/quotation-approval#ask-for-and-record-an-advance | Available (none/percent/fixed; record advance payment from quotation; moves to work order on conversion) | quotations.routes.ts advanceAmount; payments.routes.ts kind "advance" |
| Conversion to work order | work-orders/convert-quotation-to-work-order | Available (approved only, exactly one) | POST /:id/convert |
| History | quotations/understanding-quotations#history | Available | historyEntry in service.ts; bits.tsx HistoryList |
| Every status explained | quotations/understanding-quotations#every-status-explained | Available | models/business.ts QUOTATION_STATUSES; lib/business.ts quotationStatus |
| Duplicate quotation | quotations/create-quotation#duplicate-a-quotation | Available | POST /:id/duplicate |
| Cancel quotation | quotations/quotation-approval#cancel-a-quotation | Available (not for approved) | POST /:id/cancel |
| Invoice directly from an approved quotation | quotations/understanding-quotations#frequently-asked-questions | Partly available: supported by the API (`quotationId` on POST /invoices) and `/business/invoices/new?quotationId=`, but no button on the quotation page | invoices.routes.ts; invoices/new/page.tsx |
| **Work orders** | | | |
| Understanding | work-orders/understanding-work-orders | Available | workorders.routes.ts; work-orders/page.tsx |
| Creating (directly) | work-orders/create-work-order | Available (lines cannot be rewritten from the UI afterwards; API allows only before start and only for direct work orders) | POST /work-orders; work-orders/new/page.tsx |
| Converting from quotation | work-orders/convert-quotation-to-work-order | Available | quotations.routes.ts POST /:id/convert |
| Assigning employees | work-orders/carry-out-work-order#schedule-the-job-and-choose-the-team | Available (Team, up to 50; optional tasks to ChefoTrack Field per employee when Tasks module is on) | workorders.routes.ts PATCH assignedEmployeeIds, POST /:id/tasks |
| Scheduling | work-orders/carry-out-work-order#schedule-the-job-and-choose-the-team | Available (date only, no time slots; pending → scheduled when a date is set) | PATCH /:id |
| Starting | work-orders/carry-out-work-order#step-by-step | Available (Start work) | POST /:id/status, NEXT map |
| Progress / status | work-orders/understanding-work-orders#every-status-explained | Available (Pending, Scheduled, In progress, On hold, Completed, Cancelled; no percent-complete) | WORK_ORDER_STATUSES; NEXT map |
| Actual quantities | work-orders/carry-out-work-order#record-the-quantities-actually-done | Available | PATCH /:id actuals; service.ts buildCommercial billed quantities |
| Additional work and customer approval | work-orders/additional-work | Available (staff-recorded approval only; no customer link for additional work) | POST /:id/additional, /:id/additional/decide |
| Completing | work-orders/carry-out-work-order#complete-the-work-order | Available (note required if extra work pending) | POST /:id/status completed |
| Completion records / notes | work-orders/carry-out-work-order#complete-the-work-order | Available (Done on date, completion notes, photos/files; no customer sign-off capture) | completionNotes, actualDate, attachments in workorders.routes.ts |
| Attachments (photos, files) | work-orders/carry-out-work-order#attach-photos-and-files | Available | POST /:id/attachments |
| History | work-orders/understanding-work-orders#history | Available | history in workorders.routes.ts |
| Converting to invoice | work-orders/invoice-work-order, invoices/create-invoice | Available (one invoice per work order; approved lines at actual quantities; advance applied on issue; multi-work-order invoice in API only) | invoices.routes.ts POST / workOrderIds; invoices/new/page.tsx FromSource |
| **Troubleshooting** | | | |
| Quotation cannot be created / sent | troubleshooting/quotation-cannot-be-created-or-sent | Available | quotations.routes.ts error messages |
| Customer GSTIN is rejected | troubleshooting/customer-gstin-rejected | Available | service.ts assertGstin; customer-form.tsx |
| Cannot convert quotation to a work order | troubleshooting/cannot-convert-quotation-to-work-order | Available | quotations.routes.ts /convert |
| Additional work is waiting for approval | troubleshooting/additional-work-waiting-for-approval | Available | workorders.routes.ts /additional, /status |
