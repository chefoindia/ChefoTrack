---
id: modules-turn-on-off
title: "Turn modules on and off (and the paid-module consent)"
slug: modules/turn-modules-on-and-off
category: modules
order: 20
description: "How to choose modules after sign-up and change them later in Settings, how dependencies work, what the Quotation & Billing consent dialog asks, and what happens to your data."
audience: [owner, admin]
module: modules
permissions: [settings.manage]
status: available
keywords: [enable module, disable module, activate, deactivate, switch on, switch off, choose your modules, onboarding modules, paid module, consent, accept charges, quotation and billing price, turn off billing, decide later]
related: [modules/available-modules, subscription/pricing-and-free-trial, troubleshooting/module-not-visible, getting-started/onboarding-checklist]
reviewed: 2026-12-27
---

This article shows how to switch modules on or off, both right after registering and later in Settings, and what the paid-module consent for Quotation & Billing means.

## What it does

- **After sign-up**, the owner sees **What will you use ChefoTrack for?** with a card for each main module.
- **Any time later**, the same choices (plus a few extra switches) are under **Settings → Modules & features**.
- Switching **Employee tracking** or **Quotation & Billing** on (when it was off) shows a window with what it contains and its price. It is switched on only after the owner ticks that they agree.

## Who can use it

| Action | Who |
|---|---|
| Open the sign-up module screen | Company owner only |
| Change switches in Settings | Anyone with *Change company settings* (`settings.manage`); the owner always has it |
| Switch **on** Quotation & Billing | Company owner only |
| Switch **off** Quotation & Billing | Anyone with *Change company settings* |

Other users see the switches greyed out with *You can view these settings. Changing them needs the "Change company settings" permission.*

## Where to find it

- Right after registering: the page **What will you use ChefoTrack for?** (`/onboarding/modules`), opened from the registration success screen.
- Later: **Sidebar → Company → Settings → Modules & features**.

## Step by step: choose modules after sign-up

1. On **What will you use ChefoTrack for?**, look at the two modules: **Module 1 · Your team in the field** (the **Employee tracking** card, and under it Live location tracking, Attendance, Work zones, Tasks, Leave requests, Breaks, SOPs) and **Module 2 · Customers and money** (Quotation & Billing; while it is off, also *Customer list only*, which is free). The parts of Employee tracking show only while its card is on.
2. Click a card to switch it **On** or **Off**.
   - **Employee tracking** is ₹99 per active employee a month. Switch it off if you only want quotations and invoices: employees are then not charged and the employee pages are hidden. To keep attendance but stop location sharing, leave it on and switch off **Live location tracking** under it instead.
   - The counter at the bottom names the paid modules you chose, for example *Employee tracking + Quotation & Billing selected*.
3. Click **Continue** to save, or **Decide later** to keep the starting values and go to the dashboard.

<!-- screenshot: /onboarding/modules | Module cards with On/Off badges and the "Paid · ₹299/month" label on Quotation & Billing -->
![Screenshot of the Choose your modules page in the ChefoTrack Owner portal](/docs-assets/portal/onboarding-modules.webp "Choose your modules — shown with an example company")

After **Continue** you go to the **Dashboard**. If you switched on Quotation & Billing and switched off Attendance, you go to **Business overview** instead.

## Step by step: change modules later

1. Open **Settings → Modules & features**.
2. Use the main switch at the top of the **Employee tracking** or **Quotation & Billing** card, the switches inside **Employee tracking** (*Choose what your team uses* and *Phone alerts*), and the section switches inside **Quotation & Billing** (*Choose the sections you use*: Quotations, Work orders, Invoices, Payments page, Credit notes & refunds, Financial reports).
3. Click **Save changes** at the bottom. You see *Features saved*.

Nothing changes until you click **Save changes**. **Discard** puts the switches back.

## Step by step: switch on Quotation & Billing

1. Click the **Quotation & Billing · ₹299/month** switch (or the card on the sign-up screen).
2. The dialog **Quotation & Billing is a paid module** opens. Read it:
   - Price **₹299 per month** for your whole company, however many quotations, invoices or users you have.
   - Added to your **monthly ChefoTrack invoice** as a separate line, next to the ₹99 per active employee.
   - **Charged by the day.** The dialog works out this month for you, for example *Switch it on today and December costs about ₹48.23 (5 of 31 days).* After that it is ₹299 for each full month.
   - Days inside your free trial are not charged.
   - Switch it off any time; charging stops that day, and your customers, quotations and invoices are kept.
   - No setup fee, no contract, and nothing is ever locked if a bill is late.
3. Tick **I agree to pay ₹299 a month for Quotation & Billing, added to my monthly ChefoTrack invoice from today.**
4. Click **Switch on for ₹299/month**. **Customers** switches on with it.
5. In Settings, click **Save changes**. On the sign-up screen, click **Continue**.

<!-- screenshot: /settings?tab=features | "Quotation & Billing is a paid module" dialog with the agreement checkbox ticked -->
![Screenshot of the Settings → Modules & features page in the ChefoTrack Owner portal](/docs-assets/portal/settings-features.webp "Settings → Modules & features — shown with an example company")

Click **Not now** to close the dialog without switching it on. If someone other than the owner opens the dialog, it says *Only the company owner can switch on a paid module. Ask your owner to switch it on.* and has no switch-on button.

If GST is charged on ChefoTrack's fees, the dialog and agreement show *+ N% GST* after the price.

## Dependencies applied automatically

```flow
Quotation & Billing ON -> Customers turned ON
Customers OFF -> Quotation & Billing turned OFF
```

The portal changes the other switch for you as soon as you click, and ChefoTrack applies the same rule when saving.

## Example

On 27 December 2026 the owner of **Kalinga Cool Services** switches on Quotation & Billing. December has 31 days and 27–31 December is 5 days, so this month's charge is ₹299 × 5 ÷ 31 = **₹48.23**. From January it is ₹299 a month. If she switches it off on 10 February, February is charged 10 days: ₹299 × 10 ÷ 28 = **₹106.79**.

## What happens next

- The sidebar shows or hides pages straight away for everyone in the company.
- The Field app picks up the change the next time it loads the company's settings.
- Switching Quotation & Billing on starts charging from that day; switching it off stops charging that day (the day you switch off is still counted, because the module was on for part of it).
- Every change is recorded in the **Audit log** with who made it. The owner's name is kept with the agreement to pay.

## Common mistakes

- Switching on a module and leaving the page without **Save changes**.
- An admin trying to switch on Quotation & Billing. Only the owner can.
- Turning Customers off to tidy the sidebar, which also turns Quotation & Billing off.

## Troubleshooting

| Message | Meaning |
|---|---|
| *Only the company owner can switch on Quotation & Billing, because it is charged monthly.* | Ask the owner to do it. |
| *Quotation & Billing costs Rs. 299 a month… Confirm the charge to switch it on.* | The agreement was not ticked. Switch it on again and accept in the dialog. |
| A page is still missing after switching on | See [Module is not visible](/docs/troubleshooting/module-not-visible). |

## Frequently asked questions

### Is my data deleted when I switch a module off?

No. *Switching a module off only hides it: nothing is deleted.* Turn it on again to see everything.

### Will I be charged for Quotation & Billing during my free trial?

No. Days inside the free trial are counted but not charged.

### Can I switch Quotation & Billing off and on again in the same month?

Yes. Each day it was on for any part of the day is charged at ₹299 ÷ days in the month. Switching it back on needs the owner's agreement to the price again, and starts a new charged stretch from that day.
