import {
  Archive,
  BadgeCheck,
  Building2,
  ClipboardList,
  Cookie,
  Database,
  FileText,
  Globe2,
  Mail,
  MapPin,
  RefreshCw,
  Scale,
  Share2,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import LegalDocument, {
  LegalCallout,
  LegalFacts,
  LegalTable,
} from "@/components/legal/LegalDocument";
import { BRAND } from "@/config/brand";
import { LEGAL_PROFILE } from "@/config/legal";
import { absoluteUrl, buildMetadata } from "@/lib/seo";

const profile = LEGAL_PROFILE;

const privacyDescription = `Read the ${BRAND.productName} Privacy Policy on how student, lead, and staff data is collected, protected, and shared under the Sri Lanka PDPA and GDPR.`;

export const metadata = buildMetadata({
  title: "Privacy Policy",
  description: privacyDescription,
  keywords: [
    "LMS privacy policy",
    "student data protection",
    "Sri Lanka PDPA",
    "GDPR compliance",
    "learning management system privacy",
    "Moodle data security",
  ],
  path: "/privacy-policy",
  type: "article",
  publishedTime: `${profile.lastUpdatedIso}T00:00:00.000Z`,
  modifiedTime: `${profile.lastUpdatedIso}T00:00:00.000Z`,
});

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": `${absoluteUrl("/privacy-policy")}#webpage`,
      url: absoluteUrl("/privacy-policy"),
      name: `Privacy Policy | ${BRAND.name}`,
      description: privacyDescription,
      inLanguage: "en",
      dateModified: profile.lastUpdatedIso,
      isPartOf: {
        "@type": "WebSite",
        "@id": `${absoluteUrl("/")}#website`,
        name: BRAND.productName,
        url: absoluteUrl("/"),
      },
      publisher: {
        "@id": `${absoluteUrl("/")}#organization`,
      },
    },
    {
      "@type": "Organization",
      "@id": `${absoluteUrl("/")}#organization`,
      name: profile.controllerName,
      url: absoluteUrl("/"),
      email: profile.supportEmail,
      address: {
        "@type": "PostalAddress",
        streetAddress: profile.address,
        addressCountry: "LK",
      },
    },
  ],
};

const highlights = [
  {
    label: "What we collect",
    title: "Student, lead & staff data",
    description:
      "Identity, contact, academic, fee, Moodle, security and communication records.",
    href: "#information-we-collect",
    icon: Database,
    tone: "violet",
  },
  {
    label: "How we protect it",
    title: "Layered security by default",
    description:
      "TLS, bcrypt hashing, AES-256-GCM secrets, RBAC, rate limits and audit trails.",
    href: "#security-breach",
    icon: ShieldCheck,
    tone: "emerald",
  },
  {
    label: "Who we share with",
    title: "Never sold. Shared to operate.",
    description:
      "Hosting, Moodle, messaging and lead partners configured by your institute.",
    href: "#sharing-third-parties",
    icon: Share2,
    tone: "blue",
  },
  {
    label: "Your rights",
    title: "Access, correct, erase & more",
    description:
      "Exercise your PDPA and GDPR rights or complain to the Data Protection Authority.",
    href: "#your-rights",
    icon: UserCheck,
    tone: "pink",
  },
];

const related = {
  href: "/terms-and-conditions",
  label: "Terms & Conditions",
  shortLabel: "Terms",
  ctaTitle: "Need help with a privacy request?",
  ctaText:
    "Email our team with your name, role, institute and account email. We verify your identity before acting and respond within one month.",
};

export default function PrivacyPolicy() {
  const sections = [
    {
      id: "introduction",
      title: "Introduction",
      summary:
        "Who we are, what this policy covers, and the privacy laws we follow.",
      icon: FileText,
      content: (
        <>
          <p>
            Welcome to {BRAND.productName}. {profile.controllerName} (&quot;we&quot;,
            &quot;us&quot;, &quot;our&quot;) operates the {BRAND.productName}{" "}
            Learning Management System available at {profile.serviceHost} (the
            &quot;Service&quot;). We are committed to protecting the privacy of
            prospective students, enrolled learners, guardians, instructors, and
            administrative staff, and to processing personal data lawfully,
            fairly, and transparently.
          </p>
          <p>
            This Privacy Policy explains what personal data we collect, how we
            use and protect it across admissions, academics, fees, exams,
            certificates, communications, and Moodle synchronization, and what
            rights you have over your data.
          </p>
          <LegalCallout icon={Scale} title="Regulatory alignment">
            <p>
              We align our practices with the{" "}
              <strong>
                Sri Lanka Personal Data Protection Act No. 9 of 2022
              </strong>{" "}
              (the &quot;PDPA&quot;) and, where applicable, the{" "}
              <strong>EU General Data Protection Regulation (EU) 2016/679</strong>{" "}
              (the &quot;GDPR&quot;).
            </p>
          </LegalCallout>
        </>
      ),
    },
    {
      id: "controller-contact",
      title: "Data Controller and Contact",
      summary:
        "The operator responsible for the Service and how to reach our privacy team.",
      icon: Building2,
      content: (
        <>
          <p>
            {profile.controllerName} operates the Service and handles privacy
            requests in coordination with the institute using this LMS. Where an
            institute uses the Service to manage its own student and staff
            records, that institute is responsible for its records and for
            providing notices to its learners.
          </p>
          <LegalFacts
            items={[
              {
                label: "Operator",
                value: profile.controllerName,
                icon: Building2,
              },
              {
                label: "Address",
                value: profile.address,
                icon: MapPin,
              },
              {
                label: "Service",
                value: `${BRAND.productName} — ${profile.serviceHost}`,
                icon: Globe2,
              },
              {
                label: "Contact email",
                value: profile.supportEmail,
                href: `mailto:${profile.supportEmail}`,
                icon: Mail,
              },
            ]}
          />
        </>
      ),
    },
    {
      id: "information-we-collect",
      title: "Information We Collect",
      summary:
        "The categories of personal data we process for prospects, students, instructors and staff.",
      icon: Database,
      content: (
        <>
          <p>
            Depending on your role (prospect, student, instructor, or staff), we
            collect and process the following categories of personal data:
          </p>
          <ul>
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
              exam schedules, grades, and issued digital certificates
              (including public verification codes).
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
              <strong>Uploaded Files:</strong> profile images, student or
              course documents, and receipt attachments uploaded to the Service.
            </li>
          </ul>
        </>
      ),
    },
    {
      id: "how-we-collect",
      title: "How We Collect Information",
      summary:
        "Direct submissions, staff entry, connected platforms and automated security logs.",
      icon: ClipboardList,
      content: (
        <ul>
          <li>
            <strong>Direct submissions:</strong> when you submit a course
            enquiry, register as a student, update your profile, record fees, or
            upload documents.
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
      ),
    },
    {
      id: "use-legal-bases",
      title: "How We Use Your Data & Legal Bases",
      summary:
        "Each processing purpose mapped to the data involved and the lawful basis under the PDPA and GDPR.",
      icon: Scale,
      content: (
        <>
          <p>
            We process personal data only where a lawful basis exists under the
            PDPA (section 14) and GDPR (Article 6):
          </p>
          <LegalTable
            columns={["Purpose", "Typical data", "Legal basis"]}
            rows={[
              [
                "Admissions & enquiries",
                "Name, contact details, course interest, source/UTM parameters, counselor notes",
                "Consent or pre-contractual steps",
              ],
              [
                "Delivering education & portal access",
                "Enrollments, batches, Moodle mappings, exams, grades, certificates",
                "Performance of contract",
              ],
              [
                "Fee management & receipts",
                "Fee schedules, installments, invoices, payment records, receipts",
                "Contract and legal obligations",
              ],
              [
                "Course & administrative communications",
                "Email, phone/WhatsApp, delivery logs, schedules, exam updates, reminders",
                "Contract or legitimate interests",
              ],
              [
                "Security, audit trails & rate limiting",
                "Session tokens, hashed credentials, IP address, user agent, audit events",
                "Legitimate interests and legal obligations",
              ],
              [
                "Certificate verification",
                "Student name, course title, issue date, status, unique verification code",
                "Legitimate interests",
              ],
            ]}
          />
        </>
      ),
    },
    {
      id: "certificate-verification",
      title: "Public Certificate Verification",
      summary:
        "How we confirm certificate authenticity while limiting the data shown publicly.",
      icon: BadgeCheck,
      content: (
        <>
          <LegalCallout
            icon={BadgeCheck}
            tone="emerald"
            title="Minimal data by design"
          >
            <p>
              Certificates issued through {BRAND.productName} include a unique
              verification code and QR link pointing to{" "}
              <code>/verify/[code]</code>. To protect student privacy, that page
              displays only the minimal information required to confirm
              authenticity (such as certificate status, student name, course
              title, issue date, and verification code) and is marked{" "}
              <code>noindex</code> to discourage search-engine indexing.
            </p>
          </LegalCallout>
          <p>
            Employers and other third parties should only verify a certificate
            using the code or QR link provided by the certificate holder.
          </p>
        </>
      ),
    },
    {
      id: "cookies-storage",
      title: "Cookies & Session Storage",
      summary:
        "Essential authentication cookies, preference storage and institute-configured campaign measurement.",
      icon: Cookie,
      content: (
        <>
          <p>
            We use essential cookies and browser storage solely to operate the
            Service securely:
          </p>
          <ul>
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
          <p>
            We do not use cookies for third-party behavioural advertising inside
            the authenticated LMS. Where an institute enables campaign
            measurement, the public enquiry page (<code>/l</code>) may load a
            configured Meta Pixel to record enquiry submissions for that
            institute. Blocking essential cookies may prevent you from signing
            in.
          </p>
        </>
      ),
    },
    {
      id: "sharing-third-parties",
      title: "Sharing & Third-Party Services",
      summary:
        "We never sell personal data; sharing is limited to providers needed to operate the LMS.",
      icon: Share2,
      content: (
        <>
          <p>
            We do <strong>not</strong> sell personal data. We share data only as
            needed to run the LMS:
          </p>
          <ul>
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
        </>
      ),
    },
    {
      id: "data-retention",
      title: "Data Retention",
      summary:
        "How long different record types are kept and what governs deletion.",
      icon: Archive,
      content: (
        <>
          <p>
            We keep personal data only for as long as needed for the purposes
            described in this policy or as required by law:
          </p>
          <LegalTable
            columns={["Record type", "Retention approach"]}
            rows={[
              [
                "Student, academic & certificate records",
                "Retained for as long as needed to support education delivery, transcripts, and ongoing certificate verification.",
              ],
              [
                "Fee & financial records",
                "Retained in accordance with applicable accounting and tax laws.",
              ],
              [
                "Audit trail events",
                "Automatically purged after the configured retention window (default 3 years / 1,095 days, unless adjusted by the institute administrator).",
              ],
              [
                "Leads & enquiry records",
                "Retained until converted, archived, or deleted upon request.",
              ],
              [
                "Session tokens",
                "Revoked on sign-out or removed automatically upon expiry.",
              ],
            ]}
          />
        </>
      ),
    },
    {
      id: "security-breach",
      title: "Security & Breach Handling",
      summary:
        "The safeguards protecting the Service and our notification commitment if a breach occurs.",
      icon: ShieldCheck,
      content: (
        <>
          <p>
            We apply layered technical and organizational safeguards, including
            TLS/HTTPS encryption in transit, salted bcrypt password hashing,
            AES-256-GCM encryption for stored integration secrets, role-based
            access control (RBAC), tiered rate limiting, content-security
            headers on uploaded files, and audit logging.
          </p>
          <LegalCallout
            icon={ShieldCheck}
            tone="emerald"
            title="Breach notification"
          >
            <p>
              If a personal-data breach poses a risk to your rights and
              freedoms, we will investigate, contain the incident, and notify
              affected individuals and relevant authorities as required under
              the Sri Lanka PDPA and GDPR.
            </p>
          </LegalCallout>
        </>
      ),
    },
    {
      id: "students-minors",
      title: "Students & Minors",
      summary:
        "Guardian consent and how parents or guardians can make requests for minors.",
      icon: Users,
      content: (
        <p>
          Where an institute enrolls students under the age of 18 (or the
          applicable age of consent in their jurisdiction), the institute is
          responsible for obtaining verifiable parental or guardian consent
          before collecting personal data. Parents or guardians may contact{" "}
          <a href={`mailto:${profile.supportEmail}`}>{profile.supportEmail}</a>{" "}
          to review, correct, or request deletion of a minor&apos;s data.
        </p>
      ),
    },
    {
      id: "international-transfers",
      title: "International Transfers",
      summary:
        "Safeguards used when cloud or messaging providers process data across borders.",
      icon: Globe2,
      content: (
        <p>
          Primary data processing is performed for Sri Lankan operations. Where
          cloud hosting, email, messaging, or CDN providers process data outside
          Sri Lanka or the EEA, we rely on appropriate safeguards such as
          contractual protections recognized under section 26 of the Sri Lanka
          PDPA and GDPR Standard Contractual Clauses where applicable.
        </p>
      ),
    },
    {
      id: "your-rights",
      title: "Your Rights",
      summary:
        "Access, correction, erasure, restriction, portability, consent withdrawal and complaints.",
      icon: UserCheck,
      content: (
        <>
          <p>Subject to applicable law, you may request to:</p>
          <ul>
            <li>Access a copy of the personal data we hold about you.</li>
            <li>
              Correct inaccurate or incomplete profile or academic details.
            </li>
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
                target="_blank"
                rel="noopener noreferrer"
              >
                Sri Lanka Data Protection Authority
              </a>{" "}
              or your local supervisory authority.
            </li>
          </ul>
          <LegalCallout
            icon={UserCheck}
            tone="violet"
            title="How to exercise your rights"
          >
            <p>
              Contact{" "}
              <a href={`mailto:${profile.supportEmail}`}>
                {profile.supportEmail}
              </a>{" "}
              with enough detail for us to identify your records. We may verify
              your identity before acting on a request and respond within one
              month.
            </p>
          </LegalCallout>
        </>
      ),
    },
    {
      id: "policy-changes",
      title: "Changes to This Policy",
      summary: "How updates are published and what continued use means.",
      icon: RefreshCw,
      content: (
        <p>
          We may update this Privacy Policy as the LMS evolves. Material changes
          will be reflected on this page with an updated &quot;Last updated&quot;
          date. Continued use of the Service after updates take effect indicates
          acceptance of the revised policy.
        </p>
      ),
    },
    {
      id: "contact-us",
      title: "Contact Us",
      summary: "Key contact details for privacy requests and questions.",
      icon: Mail,
      content: (
        <>
          <LegalFacts
            items={[
              {
                label: "Operator",
                value: profile.controllerName,
                icon: Building2,
              },
              {
                label: "Address",
                value: profile.address,
                icon: MapPin,
              },
              {
                label: "Service",
                value: `${BRAND.productName} (${profile.serviceHost})`,
                icon: Globe2,
              },
              {
                label: "Email",
                value: profile.supportEmail,
                href: `mailto:${profile.supportEmail}`,
                icon: Mail,
              },
            ]}
          />
          <p>
            For privacy requests, include your name, role, institute, and the
            email address associated with your account so we can locate your
            records quickly.
          </p>
        </>
      ),
    },
  ];

  return (
    <LegalDocument
      title="Privacy Policy"
      eyebrow="Privacy & data protection"
      subtitle={`How ${BRAND.productName} collects, uses, shares, and protects personal data across admissions, academics, fees, communications, and Moodle sync.`}
      icon={ShieldCheck}
      profile={profile}
      appliesTo="Prospects, students, guardians, instructors & staff"
      highlights={highlights}
      sections={sections}
      related={related}
      structuredData={structuredData}
    />
  );
}
