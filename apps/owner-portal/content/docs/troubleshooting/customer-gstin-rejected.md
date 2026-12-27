---
id: troubleshooting-customer-gstin
title: "Customer GSTIN is rejected"
slug: troubleshooting/customer-gstin-rejected
category: troubleshooting
order: 220
description: "Why ChefoTrack says a customer's GSTIN is not valid, how the check works, and how to fix a wrong state or IGST/CGST mix-up caused by the GSTIN."
audience: [owner, admin, manager, accountant]
module: customers
permissions: [customers.manage]
status: available
keywords: [gstin invalid, gst number not valid, gstin error, check digit, wrong gst number, gstin state mismatch, igst instead of cgst, gstin rejected, gst no]
related: [customers/create-customers, quotations/gst-discounts-and-totals]
reviewed: 2026-12-27
---

## Problem

When you add or edit a customer, ChefoTrack shows "This GSTIN is not valid: check the 15 characters", or the server says "That GSTIN is not valid. It has 15 characters, like 21AAACB1234C1Z5, and the last one is a check digit." The customer cannot be saved. Or the customer saves, but their documents show the wrong state or IGST instead of CGST + SGST.

## Possible causes

1. **A typing mistake**: a missing or extra character, O typed for 0, I for 1.
2. **The check digit does not match.** The 15th character is calculated from the first 14; one wrong character anywhere makes the whole GSTIN invalid.
3. **The pattern is wrong**: a GSTIN is 2 digits (state code), 10 characters of PAN (5 letters, 4 digits, 1 letter), 1 entity number (1–9 or a letter), the letter `Z`, and the check character.
4. **The GSTIN's state differs from the billing address state.**
5. **The customer is not GST-registered** and a PAN or another number was typed in the GSTIN box.

## How to identify the issue

| What you see | Cause |
|---|---|
| The **GSTIN** box turns red at 15 characters with no "Valid format · <state>" hint, and saving shows "This GSTIN is not valid: check the 15 characters" | 1, 2, 3 or 5 |
| Fewer than 15 characters typed: the hint still reads "15 characters. Leave empty for an unregistered customer." | 1 |
| The GSTIN is accepted but a yellow line says "The GSTIN is registered in …, but the address says …. GST follows the GSTIN." | 4 |
| A quotation for a local customer shows IGST | 4 (the GSTIN belongs to another state) |

ChefoTrack checks the format and the check digit only. It does not look the GSTIN up on the GST portal, so a GSTIN can be valid in format but not registered.

## How to fix it

1. Ask the customer for their GSTIN in writing (from their GST certificate or an invoice they issued) and compare it character by character.
2. In **Business → Customers →** the customer → **Edit**, retype it in **GSTIN**. ChefoTrack keeps only letters and digits and turns them to capitals.
3. When it is right, the hint shows "Valid format · <state name>".
4. If the customer is not registered, leave **GSTIN** empty and fill the billing address **State** instead.
5. If the yellow state warning appears, decide which is correct: GST follows the GSTIN. Correct the billing address **State** to match, or correct the GSTIN.
6. Click **Save**.
7. For a quotation that already shows the wrong GST type: if it is a draft, open **Edit**, set **Place of supply** and **GST** in the grey box under the lines by hand (a saved draft keeps its earlier GST choice), and click **Save draft**; the corrected customer details are taken on saving. If it was already sent, make a revision.

## Expected result

The customer saves with the GSTIN, the state fills from the GSTIN's first two digits, and new quotations show CGST + SGST for customers in your state and IGST for customers in another state.

## When to contact support

If a GSTIN that is shown as active on the government GST portal is still rejected by ChefoTrack, contact ChefoTech with the GSTIN.

- Phone / WhatsApp: **+91 99381 79834** (second number +91 97777 05759)
- E-mail: **chefoindia25@gmail.com**
