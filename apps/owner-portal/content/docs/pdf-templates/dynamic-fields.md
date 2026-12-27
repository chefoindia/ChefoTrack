---
id: pdf-templates-dynamic-fields
title: "Dynamic fields in document designs"
slug: pdf-templates/dynamic-fields
category: pdf-templates
order: 40
description: "The complete list of {{fields}} you can use in ChefoTrack document designs, which documents fill each one, and where fields work: custom text, the footer, the document title and the copy label."
audience: [owner]
module: pdf-templates
permissions: [templates.manage]
status: available
keywords: [dynamic fields, merge fields, placeholders, variables, template variables, customer name field, invoice number field, double braces, custom text, footer text, greeting, dear sir, mail merge, template tags]
related: [pdf-templates/customize-template, pdf-templates/overview, settings/billing-settings]
reviewed: 2026-12-27
---

This article lists every field you can type into a document design, such as `{{customer_name}}`, and what each one prints on each kind of document.

## What it does

A field is a name in double braces. When a PDF is made, ChefoTrack replaces it with the value from the document or your settings. For example the footer text

`{{company_name}} · {{company_phone}} · {{company_email}}`

prints as "Sharma Cooling Services · 90000 12346 · accounts@sharmacooling.example".

"A field with no value prints nothing": an unknown field or one the document does not have is left blank, never printed as braces.

## Where fields work

- **Custom text** sections: the heading and the text.
- The **Footer** text.
- The **Document title** section: the **Title** text and the **Copy label**.

Fields do not work in the column headings or in the letterhead.

## Who can use it

*Design document templates* (`templates.manage`).

## Where to find it

In the designer, the **Fields** tab lists every field by group. "Use these in Custom text and the footer. Click one to copy it." In a **Custom text** section, buttons under the text box insert a field where you click.

<!-- screenshot: /business/templates/[id] | Fields tab with the Company, Customer, Document, Amounts and Payment groups -->

## The fields

| Field | Label in the Fields tab | Prints |
|---|---|---|
| `{{company_name}}` | Company name | Your legal name from Billing settings (else company name) |
| `{{company_address}}` | Company address | Your address on one line |
| `{{company_gstin}}` | Company GSTIN | Your GSTIN |
| `{{company_phone}}` | Company phone | |
| `{{company_email}}` | Company e-mail | |
| `{{company_website}}` | Website | |
| `{{customer_name}}` | Customer name | |
| `{{customer_address}}` | Customer address | Billing address on one line |
| `{{customer_gstin}}` | Customer GSTIN | |
| `{{customer_phone}}` | Customer phone | |
| `{{contact_person}}` | Contact person | Quotations: the customer's contact person |
| `{{greeting}}` | Greeting (Dear …,) | Quotations: "Dear Mr. A. Mohanty," or "Dear Sir/Madam," |
| `{{subject}}` | Subject | Quotations: the title |
| `{{subject_for}}` | " for &lt;subject&gt;" (blank when none) | Quotations: " for AC servicing", so "Our quotation{{subject_for}}" reads well with or without a title |
| `{{prepared_by}}` | Prepared by | Quotations: who prepared it |
| `{{document_number}}` | Document number | The number of this document |
| `{{quotation_number}}` | Quotation number | Quotations; on invoices and work orders, the linked quotation(s) |
| `{{invoice_number}}` | Invoice number | Invoices; on credit notes, the invoice credited |
| `{{document_date}}` | Date | The document's date in your date format |
| `{{invoice_date}}` | Invoice date | Invoices |
| `{{due_date}}` | Due date | Invoices |
| `{{valid_until}}` | Valid until | Quotations |
| `{{work_description}}` | Work description | Work orders: "What is to be done" |
| `{{subtotal}}` | Subtotal | Quotations, invoices |
| `{{tax_amount}}` | Tax amount | Quotations, invoices |
| `{{grand_total}}` | Grand total | Quotations, invoices, work orders, credit notes (its amount) |
| `{{advance_paid}}` | Advance paid | Invoices: confirmed advances applied |
| `{{amount_paid}}` | Amount paid | Invoices: confirmed payments; receipts: the amount received |
| `{{remaining_balance}}` | Remaining balance | Invoices: the balance |
| `{{amount_in_words}}` | Amount in words | Quotations and invoices (grand total), receipts (amount) |
| `{{payment_method}}` | Payment method | Receipts |
| `{{bank_details}}` | Bank details | Account name, number, IFSC, bank, branch, UPI, one per line |
| `{{upi_id}}` | UPI ID | |
| `{{authorized_signature}}` | Signatory label | Your signatory label, for example "Authorised signatory" |

Amounts print as "Rs. 11,116.00". Company and payment fields work on every document type.

On **customer statements** and **financial reports** every field prints a real value or nothing:

| Document | Fields filled |
|---|---|
| Customer statement | Company and payment fields; `{{customer_name}}`, `{{customer_address}}`, `{{customer_phone}}`, `{{customer_gstin}}`, `{{contact_person}}`, `{{greeting}}`; `{{document_number}}` ("Statement"); `{{document_date}}` (the day it is made); `{{remaining_balance}}` (the closing amount due, 0 when the customer is in credit) |
| Financial report | Company and payment fields; `{{document_number}}` (the report name and period); `{{document_date}}` (the day it is made) |

Any other field (for example `{{invoice_number}}` or `{{grand_total}}`) prints nothing on these two types. Bank details print only if you saved them in Billing settings.

In the designer, the preview with **Sample data** prints sample values for these fields; a downloaded statement or report never does.

## Example

A covering note on a quotation, as a **Custom text** section placed after **Customer / bill to**:

```
{{greeting}}
Thank you for the opportunity. Please find our quotation{{subject_for}} below. The prices are valid until {{valid_until}}.
```

For a quotation titled "AC servicing" for contact "Mr. A. Mohanty (Facility Manager)", valid until 11/01/2027, it prints:

"Dear Mr. A. Mohanty,
Thank you for the opportunity. Please find our quotation for AC servicing below. The prices are valid until 11/01/2027."

The text in brackets after a contact person's name is left out of the greeting.

## Common mistakes

- Single braces or spaces in the name: `{customer_name}` prints as typed. Use `{{customer_name}}` (spaces inside the braces are allowed).
- Using quotation-only fields such as `{{greeting}}` in an invoice design: they print nothing.

## Frequently asked questions

### Can I make my own fields?

No. Only the fields in the list are available.

### Why does my field print nothing?

The document does not have that value (for example no website in Billing settings), or the field does not apply to that document type.
