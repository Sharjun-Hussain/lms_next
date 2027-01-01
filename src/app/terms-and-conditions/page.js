import {
  AlertTriangle,
  BadgeCheck,
  Ban,
  BookOpenCheck,
  Building2,
  Copyright,
  Gavel,
  Globe2,
  Handshake,
  LockKeyhole,
  Mail,
  Plug,
  RefreshCw,
  Scale,
  ScrollText,
  UserX,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import LegalDocument, {
  LegalCallout,
  LegalFacts,
} from "@/components/legal/LegalDocument";
import { BRAND } from "@/config/brand";
import { LEGAL_PROFILE } from "@/config/legal";
import { absoluteUrl, buildMetadata } from "@/lib/seo";

const profile = LEGAL_PROFILE;

const termsDescription = `Read the ${BRAND.productName} Terms and Conditions covering accounts, enrolments, fees, certificates, acceptable use, and governing law for your institute workspace.`;

export const metadata = buildMetadata({
  title: "Terms and Conditions",
  description: termsDescription,
  keywords: [
    "LMS terms and conditions",
    "terms of service",
    "institute LMS agreement",
    "acceptable use policy",
    "fee and certificate terms",
    "Sri Lankan software terms",
  ],
  path: "/terms-and-conditions",
  type: "article",
  publishedTime: `${profile.lastUpdatedIso}T00:00:00.000Z`,
  modifiedTime: `${profile.lastUpdatedIso}T00:00:00.000Z`,
});

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": `${absoluteUrl("/terms-and-conditions")}#webpage`,
      url: absoluteUrl("/terms-and-conditions"),
      name: `Terms and Conditions | ${BRAND.name}`,
      description: termsDescription,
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
    label: "Accounts & roles",
    title: "Secure, role-based access",
    description:
      "Accurate account details, protected credentials and RBAC permissions.",
    href: "#accounts-roles-security",
    icon: LockKeyhole,
    tone: "violet",
  },
  {
    label: "Fees & invoices",
    title: "Institute-set tuition & ledger",
    description:
      "Course fees, installment plans, receipts and overdue balances.",
    href: "#fees-invoices-payments",
    icon: Wallet,
    tone: "orange",
  },
  {
    label: "Acceptable use",
    title: "Fair, lawful platform use",
    description:
      "No spam, malware, scraping, impersonation or permission bypass.",
    href: "#acceptable-use",
    icon: Ban,
    tone: "red",
  },
  {
    label: "Governing law",
    title: "Sri Lankan jurisdiction",
    description:
      "Terms governed by Sri Lankan law; retention follows the Privacy Policy.",
    href: "#governing-law",
    icon: Scale,
    tone: "emerald",
  },
];

const related = {
  href: "/privacy-policy",
  label: "Privacy Policy",
  shortLabel: "Privacy",
  ctaTitle: "Questions about these Terms?",
  ctaText:
    "Contact our team for clarification on accounts, fees, certificates, integrations or acceptable use before relying on these Terms.",
};

export default function TermsAndConditions() {
  const sections = [
    {
      id: "agreement",
      title: "Agreement to Terms",
      summary:
        "Who these Terms apply to and what using the Service means for you.",
      icon: Scale,
      content: (
        <>
          <p>
            By accessing or using the {BRAND.productName} Learning Management
            System available at {profile.serviceHost} (the &quot;Service&quot;),
            you agree to be bound by these Terms and Conditions and our{" "}
            <Link href="/privacy-policy">Privacy Policy</Link>. These terms
            apply to all visitors, prospective applicants, students,
            instructors, and authorized administrative staff. If you do not
            agree to these terms, do not access or use the Service.
          </p>
          <LegalCallout icon={Handshake} title="Using the Service">
            <p>
              Accessing or using the Service means you accept these Terms and
              our Privacy Policy. If you use the Service on behalf of an
              institute, you confirm you are authorised to do so.
            </p>
          </LegalCallout>
        </>
      ),
    },
    {
      id: "accounts-roles-security",
      title: "Accounts, Roles & Security",
      summary:
        "Account provisioning, credential responsibility, RBAC boundaries and incident reporting.",
      icon: LockKeyhole,
      content: (
        <>
          <p>
            Access to the staff dashboard and student portal requires an account
            provisioned by the institute administrator.
          </p>
          <ul>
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
        </>
      ),
    },
    {
      id: "admissions-enrollments-records",
      title: "Admissions, Enrollments & Academic Records",
      summary:
        "Enquiries do not guarantee admission; institute policies and student responsibilities.",
      icon: BookOpenCheck,
      content: (
        <ul>
          <li>
            Submitting an enquiry through the public lead form (
            <code>/l</code>) or any connected channel expresses interest only
            and does not guarantee admission or enrollment.
          </li>
          <li>
            Program availability, batch schedules, instructors, course content,
            and grading policies are determined and updated by the institute.
          </li>
          <li>
            Students are responsible for reviewing enrolled courses, exam
            schedules, and grade records shown in the Student Portal and
            promptly reporting any discrepancies.
          </li>
        </ul>
      ),
    },
    {
      id: "fees-invoices-payments",
      title: "Fees, Invoices & Payments",
      summary:
        "How tuition and installment plans are set, recorded, verified and followed up.",
      icon: Wallet,
      content: (
        <>
          <p>
            Course fees, installment plans, due dates, and payment terms are set
            by the institute.
          </p>
          <ul>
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
        </>
      ),
    },
    {
      id: "certificates-verification",
      title: "Certificates & Public Verification",
      summary:
        "Verification codes, certificate validity and prohibitions on forgery or misrepresentation.",
      icon: BadgeCheck,
      content: (
        <>
          <p>
            Digital certificates issued through {BRAND.productName} include a
            unique verification code and QR code accessible at{" "}
            <code>/verify/[code]</code>.
          </p>
          <ul>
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
          <LegalCallout
            icon={BadgeCheck}
            tone="orange"
            title="Check certificates at the source"
          >
            <p>
              Anyone relying on a certificate should confirm its current status
              through the official verification link before acting on it.
            </p>
          </LegalCallout>
        </>
      ),
    },
    {
      id: "third-party-integrations",
      title: "Third-Party Integrations (Moodle & Messaging)",
      summary:
        "External platforms configured by the institute and the limits of our responsibility for them.",
      icon: Plug,
      content: (
        <p>
          {BRAND.productName} integrates with external services configured by
          the institute, including Moodle LMS (for course delivery, enrollment
          sync, and grade sync), email servers (SMTP), SMS gateways (TextLK),
          WhatsApp Cloud API, Telegram Bot API, and Meta Lead Ads. Your use of
          those external platforms is also subject to their respective terms
          and privacy policies. We are not responsible for outages or changes in
          third-party services outside our control.
        </p>
      ),
    },
    {
      id: "acceptable-use",
      title: "Acceptable Use",
      summary:
        "Prohibited activity including spam, malware, scraping, permission bypass and impersonation.",
      icon: Ban,
      content: (
        <>
          <p>You agree not to use the Service:</p>
          <ul>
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
        </>
      ),
    },
    {
      id: "intellectual-property",
      title: "Intellectual Property & Uploaded Content",
      summary:
        "Ownership of the platform versus institute-uploaded course materials and records.",
      icon: Copyright,
      content: (
        <p>
          The {BRAND.productName} software, interface design, branding, and
          underlying technology remain the property of {profile.controllerName}{" "}
          and its licensors. Course materials, student records, and documents
          uploaded by the institute remain the property of the institute or
          their respective owners. You grant the Service only the limited right
          required to store, process, back up, and display such content to
          deliver the LMS.
        </p>
      ),
    },
    {
      id: "suspension-termination",
      title: "Suspension & Termination",
      summary:
        "When access can be suspended or revoked and what happens to retained records.",
      icon: UserX,
      content: (
        <p>
          The institute or {profile.controllerName} may suspend or revoke access
          immediately if you breach these Terms, compromise security, misuse
          student data, or cease to be affiliated with the institute. Upon
          termination, active sessions are revoked and access to private
          dashboards and portals ends, subject to record retention described in
          our Privacy Policy.
        </p>
      ),
    },
    {
      id: "disclaimer-liability",
      title: "Disclaimer & Limitation of Liability",
      summary:
        "Availability expectations and the limits of liability to the extent permitted by law.",
      icon: AlertTriangle,
      content: (
        <>
          <p>
            The Service is provided on an &quot;AS IS&quot; and &quot;AS
            AVAILABLE&quot; basis. We do not guarantee uninterrupted, error-free
            availability, including during scheduled maintenance or third-party
            outages.
          </p>
          <p>
            To the maximum extent permitted by law, neither{" "}
            {profile.controllerName} nor its directors, employees, or affiliates
            shall be liable for any indirect, incidental, special,
            consequential, or punitive damages, including loss of data, revenue,
            or goodwill, arising from your use of or inability to use the
            Service.
          </p>
          <LegalCallout
            icon={AlertTriangle}
            tone="red"
            title="Non-excludable liability"
          >
            <p>
              Nothing in these Terms excludes or limits liability that cannot
              lawfully be excluded or limited under applicable law.
            </p>
          </LegalCallout>
        </>
      ),
    },
    {
      id: "governing-law",
      title: "Governing Law",
      summary:
        "Sri Lankan law governs these Terms, with severability for unenforceable provisions.",
      icon: Gavel,
      content: (
        <>
          <p>
            These Terms shall be governed by and construed in accordance with
            the laws of Sri Lanka, without regard to conflict-of-law principles.
          </p>
          <p>
            If any provision of these Terms is found to be unenforceable or
            invalid, the remaining provisions will continue in full force and
            effect.
          </p>
        </>
      ),
    },
    {
      id: "changes-to-terms",
      title: "Changes to Terms",
      summary:
        "How revisions are published and what continued use after changes means.",
      icon: RefreshCw,
      content: (
        <p>
          We may revise these Terms from time to time. Updates will be posted on
          this page with a revised &quot;Last updated&quot; date. Continued use
          of the Service after changes take effect constitutes acceptance of the
          updated Terms.
        </p>
      ),
    },
    {
      id: "contact-us",
      title: "Contact Us",
      summary: "How to reach us with questions about these Terms.",
      icon: Mail,
      content: (
        <>
          <p>
            Questions about these Terms can be sent to{" "}
            <a href={`mailto:${profile.supportEmail}`}>
              {profile.supportEmail}
            </a>
            .
          </p>
          <LegalFacts
            items={[
              {
                label: "Operator",
                value: profile.controllerName,
                icon: Building2,
              },
              {
                label: "Service",
                value: `${BRAND.productName} (${profile.serviceHost})`,
                icon: Globe2,
              },
              {
                label: "Support email",
                value: profile.supportEmail,
                href: `mailto:${profile.supportEmail}`,
                icon: Mail,
              },
            ]}
          />
        </>
      ),
    },
  ];

  return (
    <LegalDocument
      title="Terms & Conditions"
      eyebrow="Terms of use & service"
      subtitle={`The rules for accessing and using ${BRAND.productName}, including accounts, enrolments, fees, certificates, integrations, acceptable use, and liability.`}
      icon={ScrollText}
      profile={profile}
      appliesTo="Visitors, applicants, students, instructors & staff"
      highlights={highlights}
      sections={sections}
      related={related}
      structuredData={structuredData}
    />
  );
}
