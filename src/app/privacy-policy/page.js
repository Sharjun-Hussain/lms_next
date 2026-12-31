import Link from "next/link";
import { BRAND } from "@/config/brand";

export const metadata = {
  title: "Privacy Policy",
  description: `Privacy Policy for ${BRAND.productName} covering student, lead, and staff data collection, Moodle sync, security, and rights under the Sri Lanka PDPA and GDPR.`,
  alternates: {
    canonical: "/privacy-policy",
  },
};

const LAST_UPDATED = "December 31, 2026";
const SERVICE_HOST = BRAND.domain || "lms.inzeedo.lk";
const CONTROLLER_NAME = BRAND.companyName || "Inzeedo";
const SUPPORT_EMAIL = BRAND.supportEmail || "info@inzeedo.lk";

export default function PrivacyPolicy() {
  return (
    <div className="container mx-auto px-4 py-12 max-w-4xl min-h-screen">
      <div className="mb-6 flex items-center justify-between gap-4 text-sm">
        <Link href="/login" className="text-primary hover:underline">
          &larr; Back to sign in
        </Link>
        <Link href="/terms-and-conditions" className="text-primary hover:underline">
          Terms and Conditions
        </Link>
      </div>

      <div className="mb-8 border-b pb-6">
        <h1 className="text-4xl font-bold tracking-tight text-primary mb-2">
          Privacy Policy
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
            1. Introduction
          </h2>
          <p className="mb-4">
            Welcome to {BRAND.productName}. {CONTROLLER_NAME} (&quot;we&quot;,
            &quot;us&quot;, &quot;our&quot;) operates the {BRAND.productName}{" "}
            Learning Management System available at {SERVICE_HOST} (the
            &quot;Service&quot;). We are committed to protecting the privacy of
            prospective students, enrolled learners, guardians, instructors, and
            administrative staff, and to processing personal data lawfully,
            fairly, and transparently.
          </p>
          <p className="mb-4">
            This Privacy Policy explains what personal data we collect, how we
            use and protect it across admissions, academics, fees, exams,
            certificates, communications, and Moodle synchronization, and what
            rights you have over your data.
          </p>
          <p>
            We align our practices with the{" "}
            <strong>
              Sri Lanka Personal Data Protection Act No. 9 of 2022
            </strong>{" "}
            (the &quot;PDPA&quot;) and, where applicable, the{" "}
            <strong>EU General Data Protection Regulation (EU) 2016/679</strong>{" "}
            (the &quot;GDPR&quot;).
          </p>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            2. Data Controller and Contact
          </h2>
          <p className="mb-3">
            {CONTROLLER_NAME} operates the Service and handles privacy requests
            in coordination with the institute using this LMS.
          </p>
          <ul className="list-disc pl-6 space-y-2 marker:text-primary">
            <li>
              <strong>Operator:</strong> {CONTROLLER_NAME}
            </li>
            <li>
              <strong>Address:</strong> 670/A, Ahamed Road, SM-14, Sri Lanka
            </li>
            <li>
              <strong>Service:</strong> {BRAND.productName} — {SERVICE_HOST}
            </li>
            <li>
              <strong>Contact Email:</strong>{" "}
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="text-primary hover:underline"
              >
                {SUPPORT_EMAIL}
              </a>
            </li>
          </ul>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            3. Information We Collect
          </h2>
          <p className="mb-3">
            Depending on your role (prospect, student, instructor, or staff), we
            collect and process the following categories of personal data:
          </p>
          <ul className="list-disc pl-6 space-y-2 marker:text-primary">
            <li>
              <strong>Identity &amp; Profile Data:</strong> full name, student
              ID, profile photo, date of birth (if provided), and account
              identifier.
            </li>
            <li>
              <strong>Contact Data:</strong> email address, phone / WhatsApp
              number, postal address, and emergency or guardian contact details.
            </li>
            <li>
              <strong>Admissions &amp; Enquiry Data:</strong> enquiries
              submitted through public lead forms, Meta Lead Ads, or messaging
              channels, including preferred courses, source/UTM parameters,
              counselor notes, and pipeline stage history.
            </li>
            <li>
              <strong>Academic &amp; Enrollment Data:</strong> programs,
              courses, batches, schedules, enrollments, attendance context,
              exam schedules, grades, and issued digital certificates (including
              public verification codes).
            </li>
            <li>
              <strong>Moodle Integration Data:</strong> Moodle user IDs, course
              mappings, enrollment statuses, and synchronized grade records
              exchanged with the institute&apos;s connected Moodle instance.
            </li>
            <li>
              <strong>Fee &amp; Billing Records:</strong> fee schedules,
              installment plans, invoices, payment amounts, payment methods,
              reference numbers, receipts, and overdue balances.
            </li>
            <li>
              <strong>Account &amp; Security Data:</strong> hashed passwords,
              assigned roles and permissions (RBAC), active session tokens,
              audit-trail events, IP addresses, and browser/device user agents.
            </li>
            <li>
              <strong>Communications Data:</strong> email, SMS, WhatsApp, and
              Telegram delivery logs, announcements, fee reminders, and support
              messages.
            </li>
            <li>
              <strong>Uploaded Files:</strong> profile images, student or course
              documents, and receipt attachments uploaded to the Service.
            </li>
          </ul>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            4. How We Collect Information
          </h2>
          <ul className="list-disc pl-6 space-y-2 marker:text-primary">
            <li>
              <strong>Direct submissions:</strong> when you submit a course
              enquiry, register as a student, update your profile, record fees,
              or upload documents.
            </li>
            <li>
              <strong>Institute staff entry:</strong> when admissions officers,
              instructors, or administrators manage student records, batches,
              exams, and certificates.
            </li>
            <li>
              <strong>Connected platforms:</strong> Moodle LMS (enrollment and
              grade sync), Meta Lead Ads, WhatsApp Cloud API, Telegram Bot, and
              SMS/email gateways configured by the institute.
            </li>
            <li>
              <strong>Automated session &amp; audit logs:</strong> IP address,
              user agent, timestamps, and security/audit events captured to
              protect accounts and prevent abuse.
            </li>
          </ul>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            5. How We Use Your Data &amp; Legal Bases
          </h2>
          <p className="mb-4">
            We process personal data only where a lawful basis exists under the
            PDPA (section 14) and GDPR (Article 6):
          </p>
          <ul className="list-disc pl-6 space-y-2 marker:text-primary">
            <li>
              <strong>Admissions &amp; enquiries:</strong> responding to your
              course interest and managing enrollment pipelines (consent or
              pre-contractual steps).
            </li>
            <li>
              <strong>Delivering education &amp; student portal access:</strong>{" "}
              managing enrollments, batches, Moodle access, exams, grades, and
              certificates (performance of contract).
            </li>
            <li>
              <strong>Fee management &amp; receipts:</strong> tracking tuition,
              installments, payment receipts, and financial reporting (contract
              and legal obligations).
            </li>
            <li>
              <strong>Course &amp; administrative communications:</strong>{" "}
              sending password resets, schedules, exam updates, and fee
              reminders via email, SMS, WhatsApp, or Telegram (contract or
              legitimate interests).
            </li>
            <li>
              <strong>Security, audit trails &amp; rate limiting:</strong>{" "}
              authenticating sessions, enforcing RBAC permissions, preventing
              unauthorized access, and troubleshooting errors (legitimate
              interests and legal obligations).
            </li>
            <li>
              <strong>Certificate verification:</strong> allowing employers or
              third parties to confirm a certificate&apos;s authenticity when
              given its unique code or QR link (legitimate interests).
            </li>
          </ul>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            6. Public Certificate Verification
          </h2>
          <p>
            Certificates issued through {BRAND.productName} include a unique
            verification code and QR link pointing to{" "}
            <code className="text-sm bg-muted px-1.5 py-0.5 rounded">
              /verify/[code]
            </code>
            . To protect student privacy, that page displays only the minimal
            information required to confirm authenticity (such as certificate
            status, student name, course title, issue date, and verification
            code) and is marked <code className="text-sm bg-muted px-1.5 py-0.5 rounded">noindex</code>{" "}
            to discourage search-engine indexing.
          </p>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            7. Cookies &amp; Session Storage
          </h2>
          <p className="mb-3">
            We use essential cookies and browser storage solely to operate the
            Service securely:
          </p>
          <ul className="list-disc pl-6 space-y-2 marker:text-primary">
            <li>
              <strong>Authentication cookies:</strong> secure JWT session
              cookies (NextAuth) that keep you signed in and protect routes.
            </li>
            <li>
              <strong>Preference storage:</strong> UI preferences such as
              light/dark theme, sidebar state, and table filters.
            </li>
            <li>
              <strong>Caching &amp; offline support:</strong> service-worker
              caching for faster loading of static assets and fonts.
            </li>
          </ul>
          <p className="mt-4">
            We do not use cookies to serve third-party behavioral advertising.
            Blocking essential cookies may prevent you from signing in.
          </p>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            8. Sharing &amp; Third-Party Services
          </h2>
          <p className="mb-3">
            We do <strong>not</strong> sell personal data. We share data only as
            needed to run the LMS:
          </p>
          <ul className="list-disc pl-6 space-y-2 marker:text-primary">
            <li>
              <strong>Hosting &amp; infrastructure providers:</strong> servers,
              databases, caching, and CDN/DNS services securing the Service.
            </li>
            <li>
              <strong>Moodle LMS:</strong> course enrollment and grade
              synchronization configured by the institute.
            </li>
            <li>
              <strong>Messaging &amp; email providers:</strong> SMTP email
              providers, TextLK (SMS), WhatsApp Cloud API, and Telegram Bot API
              for notifications and reminders.
            </li>
            <li>
              <strong>Lead capture providers:</strong> Meta Lead Ads webhooks
              when enabled by the institute.
            </li>
            <li>
              <strong>Legal authorities &amp; advisers:</strong> where required
              by Sri Lankan law, court order, or regulatory obligation.
            </li>
          </ul>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            9. Data Retention
          </h2>
          <ul className="list-disc pl-6 space-y-2 marker:text-primary">
            <li>
              <strong>Student, academic &amp; certificate records:</strong>{" "}
              retained for as long as needed to support education delivery,
              transcripts, and ongoing certificate verification.
            </li>
            <li>
              <strong>Fee &amp; financial records:</strong> retained in
              accordance with applicable accounting and tax laws.
            </li>
            <li>
              <strong>Audit trail events:</strong> automatically purged after
              the configured retention window (default 3 years / 1,095 days,
              unless adjusted by the institute administrator).
            </li>
            <li>
              <strong>Leads &amp; enquiry records:</strong> retained until
              converted, archived, or deleted upon request.
            </li>
            <li>
              <strong>Session tokens:</strong> revoked on sign-out or removed
              automatically upon expiry.
            </li>
          </ul>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            10. Security &amp; Breach Handling
          </h2>
          <p className="mb-3">
            We apply layered technical and organizational safeguards, including
            TLS/HTTPS encryption in transit, salted bcrypt password hashing,
            AES-256-GCM encryption for stored integration secrets, role-based
            access control (RBAC), tiered rate limiting, content-security
            headers on uploaded files, and audit logging.
          </p>
          <p>
            If a personal-data breach poses a risk to your rights and freedoms,
            we will investigate, contain the incident, and notify affected
            individuals and relevant authorities as required under the Sri Lanka
            PDPA and GDPR.
          </p>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            11. Students &amp; Minors
          </h2>
          <p>
            Where an institute enrolls students under the age of 18 (or the
            applicable age of consent in their jurisdiction), the institute is
            responsible for obtaining verifiable parental or guardian consent
            before collecting personal data. Parents or guardians may contact{" "}
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className="text-primary hover:underline"
            >
              {SUPPORT_EMAIL}
            </a>{" "}
            to review, correct, or request deletion of a minor&apos;s data.
          </p>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            12. International Transfers
          </h2>
          <p>
            Primary data processing is performed for Sri Lankan operations.
            Where cloud hosting, email, messaging, or CDN providers process data
            outside Sri Lanka or the EEA, we rely on appropriate safeguards
            such as contractual protections recognized under section 26 of the
            Sri Lanka PDPA and GDPR Standard Contractual Clauses where
            applicable.
          </p>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            13. Your Rights
          </h2>
          <p className="mb-3">
            Subject to applicable law, you may request to:
          </p>
          <ul className="list-disc pl-6 space-y-2 marker:text-primary">
            <li>Access a copy of the personal data we hold about you.</li>
            <li>Correct inaccurate or incomplete profile or academic details.</li>
            <li>
              Request erasure of personal data where no legal, financial, or
              academic-record obligation requires retention.
            </li>
            <li>Restrict or object to certain types of processing.</li>
            <li>Withdraw consent for optional marketing communications.</li>
            <li>
              Request data portability in a structured, machine-readable format.
            </li>
            <li>
              Lodge a complaint with the{" "}
              <a
                href="https://www.dataprotection.lk"
                className="text-primary hover:underline"
                target="_blank"
                rel="noopener noreferrer"
              >
                Sri Lanka Data Protection Authority
              </a>{" "}
              or your local supervisory authority.
            </li>
          </ul>
          <p className="mt-4">
            To exercise these rights, contact{" "}
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className="text-primary hover:underline"
            >
              {SUPPORT_EMAIL}
            </a>
            . We may verify your identity before acting on a request and respond
            within one month.
          </p>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            14. Changes to This Policy
          </h2>
          <p>
            We may update this Privacy Policy as the LMS evolves. Material
            changes will be reflected on this page with an updated &quot;Last
            updated&quot; date. Continued use of the Service after updates take
            effect indicates acceptance of the revised policy.
          </p>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            15. Contact Us
          </h2>
          <ul className="list-disc pl-6 space-y-2 marker:text-primary">
            <li>
              <strong>Operator:</strong> {CONTROLLER_NAME}
            </li>
            <li>
              <strong>Address:</strong> 670/A, Ahamed Road, SM-14, Sri Lanka
            </li>
            <li>
              <strong>Service:</strong> {BRAND.productName} ({SERVICE_HOST})
            </li>
            <li>
              <strong>Email:</strong>{" "}
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="text-primary hover:underline"
              >
                {SUPPORT_EMAIL}
              </a>
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}
