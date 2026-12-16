import type { Metadata } from "next";
import Link from "next/link";
import { ContactBlock, LegalPage, LegalSection } from "@/components/legal";

export const metadata: Metadata = {
  title: "Delete your account",
  description: "How employees and company owners request deletion of their ChefoTrack account and data.",
};

export default function DeleteAccountPage() {
  return (
    <LegalPage
      title="Delete your account and data"
      intro={
        <p>
          This page explains how to ask for a ChefoTrack account — in <b>ChefoTrack Field</b> (employees) or <b>ChefoTrack Owner</b> (owners, administrators
          and supervisors) — and its data to be deleted, what is deleted, and what is kept and for how long.
        </p>
      }
    >
      <LegalSection id="employees" title="If you are an employee (ChefoTrack Field)">
        <p>Your account belongs to your employer&apos;s ChefoTrack company, so deletion goes through them. Use either route:</p>
        <ul>
          <li>
            <b>Ask your employer&apos;s ChefoTrack administrator</b> (owner, admin or HR) to remove you. They can deactivate your account at once, which signs
            you out and stops all tracking.
          </li>
          <li>
            <b>In the app:</b> open <b>Profile → Help &amp; support</b> and send a deletion request. It reaches your employer and ChefoTech.
          </li>
          <li>
            <b>Or contact ChefoTech</b> directly (details below) with your name, company name and employee ID. We confirm the request with your employer and
            act on it.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="owners" title="If you own a company account (ChefoTrack Owner)">
        <ul>
          <li>
            Before you close it, export your data: <b>Settings → Export &amp; deactivate → Download export</b>.
          </li>
          <li>
            Sign in and open <b>Settings → Export &amp; deactivate → Deactivate company</b>. Everyone is signed out, the apps stop working and all tracking stops.
          </li>
          <li>
            To have the company&apos;s data <b>deleted</b> rather than only deactivated, or if you cannot sign in, contact ChefoTech (details below) from the
            company&apos;s registered e-mail or phone.
          </li>
          <li>Administrators and supervisors: ask the company owner to remove your account from <b>Team</b>.</li>
        </ul>
      </LegalSection>

      <LegalSection title="What is deleted">
        <ul>
          <li>Your profile: name, e-mail, mobile number, photo, and sign-in credentials and sessions.</li>
          <li>All location history and device diagnostics (battery, network, permission status).</li>
          <li>Push-notification tokens and app notifications.</li>
          <li>Uploaded files and photos stored for your account.</li>
        </ul>
        <p>We complete deletion within 30 days of a confirmed request.</p>
      </LegalSection>

      <LegalSection title="What is kept, and for how long">
        <ul>
          <li>
            <b>Attendance, leave and payroll-related records</b> may be kept by your employer for as long as labour and tax laws require them to keep such
            records (in India, usually up to 8 years). After deletion of your account these records no longer allow sign-in or tracking.
          </li>
          <li>
            <b>Audit log entries</b> (who did what, and when) are kept for up to 1 year for security and dispute resolution.
          </li>
          <li>
            <b>Backups</b> are overwritten on a rolling basis; deleted data leaves them within 35 days.
          </li>
        </ul>
        <p>Location history is never kept beyond its normal retention period (90 days unless your employer set a shorter or longer one).</p>
      </LegalSection>

      <LegalSection title="Questions">
        <p>
          See the <Link href="/privacy">privacy policy</Link>, or contact us:
        </p>
        <ContactBlock />
      </LegalSection>
    </LegalPage>
  );
}
