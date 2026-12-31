import Link from "next/link";
import { BRAND } from "@/config/brand";

export const metadata = {
  title: "Terms and Conditions",
  description: `Terms and Conditions governing access to and use of the ${BRAND.productName} Learning Management System.`,
  alternates: {
    canonical: "/terms-and-conditions",
  },
};

const LAST_UPDATED = "December 31, 2026";
const SERVICE_HOST = BRAND.domain || "lms.inzeedo.lk";
const CONTROLLER_NAME = BRAND.companyName || "Inzeedo";
const SUPPORT_EMAIL = BRAND.supportEmail || "info@inzeedo.lk";

export default function TermsAndConditions() {
  return (
    <div className="container mx-auto px-4 py-12 max-w-4xl min-h-screen">
      <div className="mb-6 flex items-center justify-between gap-4 text-sm">
        <Link href="/login" className="text-primary hover:underline">
          &larr; Back to sign in
        </Link>
        <Link href="/privacy-policy" className="text-primary hover:underline">
          Privacy Policy
        </Link>
      </div>

      <div className="mb-8 border-b pb-6">
        <h1 className="text-4xl font-bold tracking-tight text-primary mb-2">
          Terms and Conditions
        </h1>
        <p className="text-muted-foreground text-lg">
          {BRAND.productName} ({SERVICE_HOST}) — operated by {CONTROLLER_NAME}
        </p>
        <p className="text-sm text-muted-foreground mt-4">
          Last updated: {LAST_UPDATED}
        </p>
      </div>

      <div className="space-y-8 text-foreground leading-relaxed">
        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            1. Agreement to Terms
          </h2>
          <p>
            By accessing or using the {BRAND.productName} Learning Management
            System available at {SERVICE_HOST} (the &quot;Service&quot;), you
            agree to be bound by these Terms and Conditions and our{" "}
            <Link
              href="/privacy-policy"
              className="text-primary hover:underline"
            >
              Privacy Policy
            </Link>
            . These terms apply to all visitors, prospective applicants,
            students, instructors, and authorized administrative staff. If you
            do not agree to these terms, do not access or use the Service.
          </p>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            2. Accounts, Roles &amp; Security
          </h2>
          <p className="mb-3">
            Access to the staff dashboard and student portal requires an account
            provisioned by the institute administrator.
          </p>
          <ul className="list-disc pl-6 space-y-2 marker:text-primary">
            <li>
              You must provide accurate, complete, and up-to-date account
              information.
            </li>
            <li>
              You are responsible for safeguarding your login credentials and
              all activity performed under your account and active sessions.
            </li>
            <li>
              Access is governed by role-based access control (RBAC). You must
              not attempt to bypass permissions, access another user&apos;s
              records, or share your account with unauthorized individuals.
            </li>
            <li>
              Notify the institute administrator immediately if you suspect
              unauthorized access or a compromised password.
            </li>
          </ul>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            3. Admissions, Enrollments &amp; Academic Records
          </h2>
          <ul className="list-disc pl-6 space-y-2 marker:text-primary">
            <li>
              Submitting an enquiry through the public lead form (
              <code className="text-sm bg-muted px-1.5 py-0.5 rounded">/l</code>
              ) or any connected channel expresses interest only and does not
              guarantee admission or enrollment.
            </li>
            <li>
              Program availability, batch schedules, instructors, course
              content, and grading policies are determined and updated by the
              institute.
            </li>
            <li>
              Students are responsible for reviewing enrolled courses, exam
              schedules, and grade records shown in the Student Portal and
              promptly reporting any discrepancies.
            </li>
          </ul>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            4. Fees, Invoices &amp; Payments
          </h2>
          <p className="mb-3">
            Course fees, installment plans, due dates, and payment terms are set
            by the institute.
          </p>
          <ul className="list-disc pl-6 space-y-2 marker:text-primary">
            <li>
              Fee balances, receipts, and payment histories recorded in{" "}
              {BRAND.productName} serve as the institute&apos;s administrative
              ledger.
            </li>
            <li>
              Payments made via approved institute channels (such as bank
              transfer, cash, or card at the office) are credited upon staff
              verification and receipt issuance.
            </li>
            <li>
              Overdue balances may result in reminders via configured messaging
              channels or temporary suspension of course/Moodle access under
              institute policy.
            </li>
          </ul>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            5. Certificates &amp; Public Verification
          </h2>
          <p className="mb-3">
            Digital certificates issued through {BRAND.productName} include a
            unique verification code and QR code accessible at{" "}
            <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
              /verify/[code]
            </code>
            .
          </p>
          <ul className="list-disc pl-6 space-y-2 marker:text-primary">
            <li>
              Certificates remain valid only while marked active in the
              Service. The institute may revoke or reissue a certificate if
              issued in error or following academic misconduct.
            </li>
            <li>
              Altering, forging, or misrepresenting a certificate or its
              verification code is strictly prohibited.
            </li>
          </ul>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            6. Third-Party Integrations (Moodle &amp; Messaging)
          </h2>
          <p>
            {BRAND.productName} integrates with external services configured by
            the institute, including Moodle LMS (for course delivery, enrollment
            sync, and grade sync), email servers (SMTP), SMS gateways (TextLK),
            WhatsApp Cloud API, Telegram Bot API, and Meta Lead Ads. Your use of
            those external platforms is also subject to their respective terms
            and privacy policies. We are not responsible for outages or changes
            in third-party services outside our control.
          </p>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            7. Acceptable Use
          </h2>
          <p className="mb-3">You agree not to use the Service:</p>
          <ul className="list-disc pl-6 space-y-2 marker:text-primary">
            <li>
              In violation of any applicable Sri Lankan or international law or
              regulation.
            </li>
            <li>
              To send unauthorized spam, unsolicited bulk messages, or harmful
              or misleading communications to leads, students, or staff.
            </li>
            <li>
              To upload malware, executable scripts, or unlawful, defamatory, or
              infringing files.
            </li>
            <li>
              To scrape, reverse-engineer, stress-test, bypass rate limits, or
              attempt unauthorized access to the API, database, or connected
              Moodle instance.
            </li>
            <li>
              To impersonate an institute staff member, instructor, student, or
              other entity.
            </li>
          </ul>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            8. Intellectual Property &amp; Uploaded Content
          </h2>
          <p>
            The {BRAND.productName} software, interface design, branding, and
            underlying technology remain the property of {CONTROLLER_NAME} and its
            licensors. Course materials, student records, and documents uploaded
            by the institute remain the property of the institute or their
            respective owners. You grant the Service only the limited right
            required to store, process, back up, and display such content to
            deliver the LMS.
          </p>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            9. Suspension &amp; Termination
          </h2>
          <p>
            The institute or {CONTROLLER_NAME} may suspend or revoke access
            immediately if you breach these Terms, compromise security, misuse
            student data, or cease to be affiliated with the institute. Upon
            termination, active sessions are revoked and access to private
            dashboards and portals ends, subject to record retention described
            in our Privacy Policy.
          </p>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            10. Disclaimer &amp; Limitation of Liability
          </h2>
          <p className="mb-3">
            The Service is provided on an &quot;AS IS&quot; and &quot;AS
            AVAILABLE&quot; basis. We do not guarantee uninterrupted,
            error-free availability, including during scheduled maintenance or
            third-party outages.
          </p>
          <p>
            To the maximum extent permitted by law, neither {CONTROLLER_NAME}{" "}
            nor its directors, employees, or affiliates shall be liable for any
            indirect, incidental, special, consequential, or punitive damages,
            including loss of data, revenue, or goodwill, arising from your use
            of or inability to use the Service.
          </p>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            11. Governing Law
          </h2>
          <p>
            These Terms shall be governed by and construed in accordance with
            the laws of Sri Lanka, without regard to conflict-of-law principles.
          </p>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            12. Changes to Terms
          </h2>
          <p>
            We may revise these Terms from time to time. Updates will be posted
            on this page with a revised &quot;Last updated&quot; date. Continued
            use of the Service after changes take effect constitutes acceptance
            of the updated Terms.
          </p>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            13. Contact Us
          </h2>
          <p>
            Questions about these Terms can be sent to{" "}
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className="text-primary hover:underline"
            >
              {SUPPORT_EMAIL}
            </a>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
