# Coverage: invoices, payments, PDF designs, billing settings

Reviewed 2026-12-27 against the code in `backend/src/modules/business/` and `apps/owner-portal/app/(app)/business/`.

| Topic | Article (slug#anchor) | Status | Evidence |
|---|---|---|---|
| What an invoice is / why | invoices/invoices-overview#what-it-does | Available | invoices.routes.ts; models/business.ts BizInvoice |
| Quotation vs invoice | invoices/invoices-overview#quotation-and-invoice-the-difference | Available | quotations.routes.ts, invoices.routes.ts |
| Create invoice from a work order | invoices/create-invoice#step-by-step-from-a-completed-work-order | Available | POST /invoices {workOrderIds}; work-orders/[id] "Make invoice" |
| Several work orders on one invoice | invoices/create-invoice#step-by-step-from-a-completed-work-order | Partly available (API accepts up to 20 work orders of one customer; the portal makes one per work order) | invoices.routes.ts workOrderIds max 20; UI sends one id |
| Invoice directly from a quotation | invoices/create-invoice#can-i-invoice-an-approved-quotation-directly | Partly available (API supports quotationId; no button in the portal) | invoices.routes.ts quotationId branch; no UI link |
| Standalone invoice | invoices/create-invoice#step-by-step-a-direct-invoice | Available | invoices/new page |
| Actual charges (actual quantities, approved extras) | invoices/create-invoice#step-by-step-from-a-completed-work-order | Available | invoices.routes.ts approved lines × actualQuantity |
| Other charges, discounts | invoices/gst-on-invoices#how-the-total-is-worked-out | Available | money.ts |
| Invoice numbering | invoices/issue-invoice#how-the-number-is-chosen | Available | service.ts nextNumber |
| Invoice date and due date | invoices/issue-invoice#invoice-date-and-due-date | Available | invoices.routes.ts; defaults.invoiceDueDays |
| GST (CGST/SGST/IGST, place of supply) | invoices/gst-on-invoices#how-the-gst-mode-is-chosen | Available | money.ts taxOn; service.ts suggestTaxMode |
| SAC/HSN | invoices/gst-on-invoices#sac-hsn-codes | Available | tax.showHsnSac; render.ts column hiding |
| Reverse charge | invoices/gst-on-invoices#reverse-charge | Available | view.ts reverse-charge note |
| Not registered for GST | invoices/gst-on-invoices#not-registered-for-gst | Available | tax.regime none |
| Round off | invoices/gst-on-invoices#how-the-total-is-worked-out | Available | money.ts roundOff |
| Issuing | invoices/issue-invoice#step-by-step | Available | POST /invoices/:id/issue |
| Advance adjustment | invoices/issue-invoice#how-advances-are-applied | Available | issue applyAdvances |
| Partial payments | payments/record-payment#full-partial-and-multiple-payments | Available | allocations; recomputeInvoice |
| Remaining balance (worked examples) | invoices/remaining-balance#example-1-advance-partial-payment-pending-cheque-credit-note | Available | service.ts recomputeInvoice |
| Downloading / printing | invoices/download-and-send-invoice#step-by-step-download-or-print | Available | GET /invoices/:id/pdf |
| Sending by e-mail | invoices/download-and-send-invoice#step-by-step-e-mail-the-invoice | Available | POST /invoices/:id/send |
| Payment reminders | invoices/download-and-send-invoice#step-by-step-send-a-payment-reminder | Partly available (manual only, no automatic reminders) | send with reminder flag |
| Share link / WhatsApp for invoices | invoices/download-and-send-invoice#can-i-share-an-invoice-on-whatsapp-or-as-a-link | Not in ChefoTrack | only quotations have share-link |
| Invoice statuses | invoices/invoices-overview#invoice-statuses | Available | service.ts status logic; displayStatus overdue |
| Cancellation | invoices/cancel-invoice#step-by-step | Available | POST /invoices/:id/cancel |
| Credit notes (full/partial) | invoices/credit-notes#step-by-step | Available | POST /invoices/:id/credit-notes |
| Invoice history | invoices/invoices-overview#invoice-history | Available | history entries |
| Edit / duplicate draft | invoices/create-invoice#edit-or-duplicate-a-draft | Available | PATCH (drafts only), duplicate |
| Payment records | payments/record-payment#what-it-does | Available | payments.routes.ts |
| Advance payments | payments/advance-payments#step-by-step | Available | quotation "Record advance payment" |
| Advance recorded directly on a work order | payments/advance-payments#can-i-record-an-advance-on-a-work-order-directly | Partly available (API accepts workOrderId; portal records advances from the quotation only) | payments page reads workOrderId but no UI link sets it |
| Partial / full payments | payments/record-payment#full-partial-and-multiple-payments | Available | allocations |
| Payment methods (exact list) | payments/record-payment#payment-methods | Available | models/business.ts paymentMethods defaults |
| UPI / bank / NEFT / RTGS / cash / cheque references | payments/record-payment#payment-methods | Available | payment-form reference hints |
| Online payment collection / gateway | payments/record-payment#does-chefotrack-collect-payments-online | Not in ChefoTrack | no gateway code; UPI QR only |
| Pending / confirmed / failed / reversed / refunded | payments/payment-status#what-it-does | Available | PAYMENT_STATUSES |
| Bounced cheques (reversal) | payments/payment-status#step-by-step-reverse-a-confirmed-payment-bounced-cheque | Available | POST /payments/:id/reverse |
| Allocation to invoices | payments/apply-payments-to-invoices#what-it-does | Available | allocate() OVER_ALLOCATED guard |
| Multiple payments / one payment many invoices | payments/apply-payments-to-invoices#example | Available | Oldest first autofill |
| Take money off an invoice | payments/apply-payments-to-invoices#step-by-step-take-money-off-an-invoice | Available (button and API both need payments.confirm) | payments/[id] page; POST /payments/:id/unallocate |
| Duplicate payment protection | payments/record-payment#duplicate-protection | Available | DUPLICATE_PAYMENT, requestId |
| Editing / deleting a payment | payments/record-payment#can-i-edit-a-payment-after-saving-it | Not in ChefoTrack (fail/reverse and re-record instead) | no PATCH/DELETE route |
| Customer payment history | payments/customer-payment-history#step-by-step-see-one-customers-payment-history | Available | customers/[id] Payments tab |
| Outstanding and overdue | payments/customer-payment-history#what-it-does | Available | overview, invoices list cards |
| Late fees / interest | payments/customer-payment-history#does-chefotrack-add-late-fees-or-interest | Not in ChefoTrack | no code |
| Receipts | payments/payment-receipts#what-it-does | Available | receiptView, GET /payments/:id/receipt |
| Receipt status for refunded payments (REFUNDED / PARTLY REFUNDED) | payments/payment-receipts#what-it-does | Available | view.ts receiptView statusLabel |
| E-mailing receipts | payments/payment-receipts#common-mistakes | Not in ChefoTrack | no send route for receipts |
| Refunds | payments/refunds#step-by-step | Available | POST /payments/:id/refund |
| Refund PDF | payments/refunds#does-a-refund-have-a-pdf | Not in ChefoTrack | no refund PDF route |
| Payment and financial reports (13 reports) | payments/financial-reports#the-reports | Available | reports.routes.ts BIZ_REPORTS |
| Report export CSV / Excel / PDF | payments/financial-reports#export-formats | Available | send(), reportPdf() |
| Report status / method filters | payments/financial-reports#can-i-filter-by-status-or-payment-method | Partly available (API only, not on the page) | reportQuery status/method |
| "This financial year" follows company FY setting | payments/financial-reports#my-financial-year-starts-in-another-month-does-this-financial-year-follow-it | Available | GET /business/meta fyStart (service.ts financialYearStart); reports/page.tsx pickRange |
| GST filing / Tally export | payments/financial-reports#can-i-export-to-tally-or-file-gstr-1-from-chefotrack | Not in ChefoTrack | no code |
| Customer statement | customers/customer-history-and-statement (other area); payments/customer-payment-history | Available | GET /customers/:id/statement |
| PDF templates overview, document types | pdf-templates/overview#what-it-does | Available | design.ts DOC_TYPES, PRESETS |
| Default template | pdf-templates/overview#step-by-step-choose-a-different-default | Available | POST /templates/:id/default |
| Create / duplicate / archive templates | pdf-templates/overview#managing-designs | Available | templates/page.tsx |
| Edit template (designer) | pdf-templates/customize-template#step-by-step | Available | templates/[id]/page.tsx |
| Logo | pdf-templates/logo-signature-and-stamp#step-by-step | Available | company logo, design.logo |
| Branding (colours, looks) | pdf-templates/customize-template#style-tab-look-fonts-colours-table | Available | design.ts LOOKS, colors |
| Fonts | pdf-templates/customize-template#style-tab-look-fonts-colours-table | Partly available (Helvetica, Times, Courier only; no ₹ glyph, no Indian scripts) | render.ts pdfText |
| Header (letterhead) | pdf-templates/customize-template#layout-tab-sections | Available | header variants |
| Footer | pdf-templates/customize-template#layout-tab-sections | Available | footer section |
| Table columns | pdf-templates/customize-template#style-tab-look-fonts-colours-table | Partly available (show/rename/width; only "move earlier"; no custom columns) | ITEM_COLUMNS, Move left button |
| Signatures and stamps | pdf-templates/logo-signature-and-stamp#step-by-step | Available | /settings/images, signature section |
| Dynamic fields | pdf-templates/dynamic-fields#the-fields | Available (statements and reports fill real values or leave a field empty, never sample data) | view.ts VARIABLES, blankView; reports.routes.ts statement / reportPdf vars |
| Page sizes, orientation, margins | pdf-templates/customize-template#page-tab-paper-logo-page-numbers-watermark | Available | design.page |
| Multi-page documents | pdf-templates/overview#what-every-pdf-includes | Available | render.ts header repeat, keep-together |
| Page numbers, watermarks | pdf-templates/customize-template#page-tab-paper-logo-page-numbers-watermark | Available | pageNumbers, watermark |
| Section padding / background / bold / border | pdf-templates/customize-template#layout-tab-sections | Available | render.ts drawBoxed |
| Live preview | pdf-templates/customize-template#step-by-step | Available | POST /templates/preview, 700 ms debounce |
| Save draft / publish / versions / reset | pdf-templates/customize-template#versions-reset-and-undo | Available | last 30 versions |
| Exporting templates / per-document design choice | pdf-templates/overview#what-designs-cannot-change | Not in ChefoTrack | no export route; UI always uses default |
| Billing settings (every field) | settings/billing-settings#business-tab | Available | business/settings/page.tsx, settings.routes.ts |
| Troubleshooting: invoice total | troubleshooting/invoice-total-looks-wrong | Available | |
| Troubleshooting: payment balance | troubleshooting/payment-balance-incorrect | Available | |
| Troubleshooting: PDF not downloading | troubleshooting/pdf-not-downloading | Available | |
| Troubleshooting: logo missing | troubleshooting/logo-not-appearing-on-pdfs | Available | |
| Troubleshooting: template formatting | troubleshooting/template-formatting-incorrect | Available | |
| Troubleshooting: cannot cancel invoice | troubleshooting/cannot-cancel-invoice | Available | |
