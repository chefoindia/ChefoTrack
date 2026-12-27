import type { Metadata } from "next";
import Link from "next/link";
import { ContactBlock, LegalPage, LegalSection } from "@/components/legal";

export const metadata: Metadata = {
  title: "Terms of service",
  description: "The terms for using ChefoTrack Owner and ChefoTrack Field.",
};

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of service"
      intro={
        <p>
          These terms apply to ChefoTrack Owner and ChefoTrack Field (&quot;ChefoTrack&quot;), provided by ChefoTech, Bhubaneswar, Odisha. By registering a
          company or using the apps you agree to them.
        </p>
      }
    >
      <LegalSection title="The service">
        <p>
          ChefoTrack is a subscription service for attendance, breaks, leave, geofenced zones and working-hours location tracking. Features depend on the
          plan your company chooses. New companies get a 14-day free trial.
        </p>
      </LegalSection>

      <LegalSection title="Accounts">
        <ul>
          <li>The person who registers a company is its owner and is responsible for the accounts created under it.</li>
          <li>Keep passwords and one-time codes private. Tell us at once if you think an account was misused.</li>
          <li>Employees sign in only through ChefoTrack Field; owners, administrators and supervisors use the web portal.</li>
        </ul>
      </LegalSection>

      <LegalSection title="The employer's responsibilities">
        <ul>
          <li>Tell employees that ChefoTrack is used, what it records, and why — and have a lawful basis to do so.</li>
          <li>Use location data only for work purposes and only as described in our <Link href="/privacy">privacy policy</Link>.</li>
          <li>Keep company data accurate, and handle employees&apos; requests to see, correct or delete their data.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Acceptable use">
        <p>
          Do not use ChefoTrack to track anyone outside working time or without their knowledge, to break the law, to attack or overload the service, or to
          copy or resell it.
        </p>
      </LegalSection>

      <LegalSection title="Fees">
        <p>
          ChefoTrack is billed monthly: a price per active employee per day, plus any paid module you choose to switch on, with GST, as shown under
          Billing before you are charged. An unpaid bill does not switch anything off: your account keeps working and we send reminders. If bills
          stay unpaid for a long time, ChefoTech will contact the owner and may suspend the account only after giving written notice. Fees already
          paid are not refundable unless the law requires it.
        </p>
      </LegalSection>

      <LegalSection title="Your data">
        <p>
          Your company owns its data. We process it only to run the service, as described in the <Link href="/privacy">privacy policy</Link>. The owner can
          export company data from Settings. See <Link href="/delete-account">account deletion</Link> for what happens when an account closes.
        </p>
      </LegalSection>

      <LegalSection title="Availability and liability">
        <p>
          We work to keep ChefoTrack available and accurate, but location and network data from phones can be delayed or missing, and the service is provided
          &quot;as is&quot;. To the extent the law allows, ChefoTech&apos;s total liability is limited to the fees your company paid in the 12 months before
          the claim, and we are not liable for indirect or consequential losses.
        </p>
      </LegalSection>

      <LegalSection title="Ending the service">
        <p>
          The owner can deactivate the company at any time from Settings. We may suspend an account that breaks these terms, after notice where possible.
        </p>
      </LegalSection>

      <LegalSection title="Changes and law">
        <p>
          We may update these terms and will change the date above when we do. These terms are governed by the laws of India, and the courts at
          Bhubaneswar, Odisha have jurisdiction.
        </p>
      </LegalSection>

      <LegalSection title="Contact">
        <ContactBlock />
      </LegalSection>
    </LegalPage>
  );
}
