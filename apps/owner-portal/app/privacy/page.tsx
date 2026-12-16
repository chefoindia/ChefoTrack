import type { Metadata } from "next";
import Link from "next/link";
import { ContactBlock, LegalPage, LegalSection } from "@/components/legal";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "How ChefoTrack Owner and ChefoTrack Field collect, use, share and delete personal data.",
};

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy policy"
      intro={
        <p>
          This policy covers <b>ChefoTrack Owner</b> (the web portal used by company owners, administrators and supervisors) and <b>ChefoTrack Field</b> (the
          Android app used by employees), both run by ChefoTech, Bhubaneswar. ChefoTrack is used by employers to record attendance and see where their field
          team is during working hours. Your employer decides to use ChefoTrack; ChefoTech processes the data on the employer&apos;s behalf.
        </p>
      }
    >
      <LegalSection title="What we collect">
        <ul>
          <li>
            <b>Identity and contact:</b> name, e-mail address, mobile number, employee ID, department and designation, and an optional profile photo.
          </li>
          <li>
            <b>Attendance:</b> check-in and check-out times (taken from our server&apos;s clock), breaks, leave requests and attendance corrections.
          </li>
          <li>
            <b>Location — only during working time:</b> the Field app records location <b>only between check-in and check-out</b>. While it does, Android
            shows a persistent notification so you always know tracking is on. Nothing is recorded before you check in or after you check out. You see and
            accept a clear notice before tracking is first turned on.
          </li>
          <li>
            <b>Device diagnostics:</b> battery level, network status, whether location permission and GPS are on, app version, and phone make/model. These
            explain gaps in tracking (for example &quot;permission lost&quot;) instead of leaving them unexplained.
          </li>
          <li>
            <b>Account and security records:</b> sign-in times, active sessions and an audit log of important actions.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Why we use it">
        <ul>
          <li>To record attendance, breaks and leave for your employer.</li>
          <li>To verify check-ins against the employer&apos;s geofenced zones (offices, sites, customer locations).</li>
          <li>To give your employer visibility of the field team during working hours, and alerts such as late arrivals or interrupted tracking.</li>
          <li>To keep accounts secure, send sign-in and verification codes, and provide support.</li>
        </ul>
        <p>We do not sell personal data, we do not show advertising, and we do not use your data to profile you for anyone else.</p>
      </LegalSection>

      <LegalSection title="Who can see it">
        <ul>
          <li>
            <b>Your employer:</b> the company owner and administrators, and supervisors for the employees in their team.
          </li>
          <li>
            <b>ChefoTech super admins:</b> only to give support. Each access requires a stated reason and is recorded in an audit log.
          </li>
          <li>
            <b>Service providers (processors)</b> that run parts of the service for us, under contract and only for that purpose:
            <ul className="mt-1.5">
              <li>MongoDB Atlas — database hosting</li>
              <li>Brevo — sending e-mail (codes, invitations, notices)</li>
              <li>Cloudinary — storing uploaded files and photos</li>
              <li>Firebase Cloud Messaging (Google) — delivering push notifications to the app</li>
            </ul>
          </li>
        </ul>
        <p>We disclose data to authorities only when the law requires it.</p>
      </LegalSection>

      <LegalSection title="How long we keep it">
        <ul>
          <li>
            <b>Location history</b> is kept for the period set by your employer in ChefoTrack (90 days unless they change it), and is then deleted
            automatically.
          </li>
          <li>
            <b>Attendance, leave and account records</b> are kept while the employer&apos;s account is active, and as described on our{" "}
            <Link href="/delete-account">account deletion page</Link> after that.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Security">
        <p>
          Data travels over encrypted connections (HTTPS). Passwords and one-time codes are stored only as hashes. Access inside each company is limited by
          role, and important actions are recorded in an audit log.
        </p>
      </LegalSection>

      <LegalSection title="Your rights">
        <p>
          You can ask to <b>see</b> the data held about you, to <b>correct</b> it, or to <b>delete</b> it. Because your employer controls the account, the
          quickest route is to ask your employer&apos;s ChefoTrack administrator. You can also contact ChefoTech directly — we will help, and where needed
          work with your employer. See <Link href="/delete-account">how to delete an account</Link>.
        </p>
        <p>
          You can stop location tracking at any time by checking out, or by turning off location permission for ChefoTrack Field (your employer will see
          that tracking was interrupted).
        </p>
      </LegalSection>

      <LegalSection title="Changes">
        <p>If we change this policy we will update the date above, and tell company owners about important changes.</p>
      </LegalSection>

      <LegalSection title="Contact">
        <ContactBlock />
      </LegalSection>
    </LegalPage>
  );
}
