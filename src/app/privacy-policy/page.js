import { BRAND } from "@/config/brand";

export const metadata = {
  title: `Privacy Policy - ${BRAND.productName}`,
  description: `Comprehensive Privacy Policy for ${BRAND.productName} (pos.inzeedo.lk) covering the Sri Lanka Personal Data Protection Act No. 9 of 2022 and the EU General Data Protection Regulation (GDPR), including Google Sign-In data practices`,
};

const LAST_UPDATED = "September 13, 2026";

export default function PrivacyPolicy() {
  return (
    <div className="container mx-auto px-4 py-12 max-w-4xl min-h-screen">
      <div className="mb-8 border-b pb-6">
        <h1 className="text-4xl font-bold tracking-tight text-primary mb-2">
          Privacy Policy
        </h1>
        <p className="text-muted-foreground text-lg">
          {BRAND.productName} (pos.inzeedo.lk) — operated by Inzeedo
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
            Welcome to {BRAND.productName}. Inzeedo (&quot;we&quot;,
            &quot;us&quot;, &quot;our&quot;) operates the {BRAND.productName}{" "}
            web application available at pos.inzeedo.lk (the
            &quot;Service&quot;). We are committed to protecting your privacy
            and to processing your personal data in a lawful, fair and
            transparent manner.
          </p>
          <p className="mb-4">
            This Privacy Policy explains what personal data we collect, why we
            collect it, how we use and protect it, and the rights you have over
            it. It applies to all users of the Service, including users who sign
            in with a Google account and users who connect Google Workspace
            services.
          </p>
          <p>
            We comply with the{" "}
            <strong>
              Sri Lanka Personal Data Protection Act No. 9 of 2022
            </strong>{" "}
            (the &quot;PDPA&quot;) and, where applicable, the{" "}
            <strong>EU General Data Protection Regulation (EU) 2016/679</strong>
            (the &quot;GDPR&quot;). This policy describes how we meet those
            obligations.
          </p>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            2. Data Controller and Identity
          </h2>
          <p className="mb-3">
            Inzeedo is the data controller responsible for the personal data
            collected through the Service.
          </p>
          <ul className="list-disc pl-6 space-y-2 marker:text-primary">
            <li>
              <strong>Data Controller:</strong> Inzeedo
            </li>
            <li>
              <strong>Registered Address:</strong> 670/A, Ahamed Road, SM-14,
              Sri Lanka
            </li>
            <li>
              <strong>Service:</strong> {BRAND.productName} — pos.inzeedo.lk
            </li>
            <li>
              <strong>Contact Email:</strong>{" "}
              <a
                href="mailto:info@inzeedo.lk"
                className="text-primary hover:underline"
              >
                info@inzeedo.lk
              </a>
            </li>
          </ul>
          <p>
            Our contact details are set out in section 23. If you have any
            questions about this policy or about how we handle your personal
            data, please contact us before raising a complaint so that we can
            resolve your concerns.
          </p>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            3. Definitions
          </h2>
          <ul className="list-disc pl-6 space-y-2 marker:text-primary">
            <li>
              <strong>Personal Data:</strong> any information relating to an
              identified or identifiable natural person (&quot;data
              subject&quot;).
            </li>
            <li>
              <strong>Processing:</strong> any operation performed on personal
              data, such as collection, storage, use, disclosure or deletion.
            </li>
            <li>
              <strong>Data Controller:</strong> the entity that determines the
              purposes and means of the processing.
            </li>
            <li>
              <strong>Data Processor:</strong> a party that processes personal
              data on behalf of the controller.
            </li>
            <li>
              <strong>Supervisory Authority:</strong> the independent public
              authority responsible for monitoring compliance with
              data-protection laws.
            </li>
            <li>
              <strong>Lawful Basis:</strong> one of the permitted legal grounds
              for processing set out in Article 6 of the GDPR and section 14 of
              the PDPA.
            </li>
          </ul>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            4. Information We Collect
          </h2>
          <p className="mb-3">
            We collect and process the following categories of personal data,
            depending on how you use the Service:
          </p>
          <ul className="list-disc pl-6 space-y-2 marker:text-primary">
            <li>
              <strong>Identity Data:</strong> first name, last name, username,
              and account identifier.
            </li>
            <li>
              <strong>Contact Data:</strong> email address, telephone numbers,
              and business address.
            </li>
            <li>
              <strong>Google Profile Data:</strong> when you use Google Sign-In,
              your Google account name, email address, profile picture and
              Google account ID (see section 5).
            </li>
            <li>
              <strong>Account & Organisation Data:</strong> organisation name,
              role, permissions, branch assignments, and access logs within the
              ERP.
            </li>
            <li>
              <strong>Transactional Data:</strong> business records you create
              in the Service, including customers, invoices, bills, inventory,
              sales, purchases and documents you upload.
            </li>
            <li>
              <strong>Technical Data:</strong> internet protocol (IP) address,
              browser type and version, time zone setting, device identifiers
              and operating system.
            </li>
            <li>
              <strong>Usage Data:</strong> information about how you use the
              Service, pages viewed, features used and actions taken.
            </li>
            <li>
              <strong>Marketing and Communications Data:</strong> your
              preferences in receiving marketing from us and your communication
              preferences.
            </li>
          </ul>
          <p className="mt-4">
            We do not collect or process sensitive categories of personal data
            (such as biometric, health, racial, religious or political data)
            unless you voluntarily provide such information in business records
            that you upload; in that event we process it only to provide the
            Service to you.
          </p>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            5. Sign in with Google
          </h2>
          <p className="mb-4">
            You may create an account or sign in to {BRAND.productName} using
            your Google account (OAuth 2.0). When you do, Google shares the
            following information with us, and <em>only</em> this information:
          </p>
          <ul className="list-disc pl-6 space-y-2 marker:text-primary mb-4">
            <li>
              <strong>Name</strong> — used to identify your user account.
            </li>
            <li>
              <strong>Email address</strong> — used as your account login and
              for account-related communication.
            </li>
            <li>
              <strong>Profile picture</strong> — displayed as your account
              avatar.
            </li>
            <li>
              <strong>Google account ID</strong> — used to securely link your
              Google identity to your {BRAND.productName} account.
            </li>
          </ul>
          <p className="mb-4">
            We use this information solely to authenticate you, create and
            maintain your account, and personalise your experience. We do{" "}
            <strong>not</strong> request, access, store or use your Gmail
            messages, Google Contacts, Google Calendar, Google Drive contents,
            or any other Google data beyond the basic sign-in profile described
            above.
          </p>
          <div className="bg-muted p-4 rounded-md border-l-4 border-primary">
            <h3 className="font-semibold mb-2">
              Managing your Google connection
            </h3>
            <p>
              You can review, manage or revoke Inzeedo&apos;s access to your
              Google account at any time from your
              <a
                href="https://myaccount.google.com/permissions"
                className="text-primary hover:underline ml-1"
                target="_blank"
                rel="noopener noreferrer"
              >
                Google account permissions page
              </a>
              . Revoking access will prevent future Google sign-ins, but
              personal data already stored within your ERP account is retained
              until you request deletion as described in sections 12 and 14.
            </p>
          </div>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            6. Google Workspace Integration
          </h2>
          <p className="mb-4">
            Certain features of {BRAND.productName} may let you connect your
            Google Workspace account — for example, uploading invoices and
            documents to a folder in your own Google Drive that you choose.
            These features act only on your explicit instruction, and any file
            you upload or export is stored in the location that you select.
          </p>
          <div className="bg-muted p-4 rounded-md border-l-4 border-primary">
            <h3 className="font-semibold mb-2">
              Google API Services User Data Policy
            </h3>
            <p>
              Inzeedo&apos;s use and transfer to any other app of information
              received from Google APIs will adhere to the
              <a
                href="https://developers.google.com/terms/api-services-user-data-policy"
                className="text-primary hover:underline ml-1"
                target="_blank"
                rel="noopener noreferrer"
              >
                Google API Services User Data Policy
              </a>
              , including the Limited Use requirements. We only request the
              minimum scopes necessary to provide the feature, and data obtained
              through Google Workspace APIs is not used for advertising
              purposes, is not sold, and is not used to develop, improve or
              train generalised AI and/or machine-learning models.
            </p>
          </div>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            7. How We Collect Information
          </h2>
          <p className="mb-3">
            We collect personal data through four channels:
          </p>
          <ul className="list-disc pl-6 space-y-2 marker:text-primary">
            <li>
              <strong>Direct interactions:</strong> when you register, fill in
              forms, create business records, or correspond with us by email or
              phone.
            </li>
            <li>
              <strong>Google authentication:</strong> when you sign in with your
              Google account (the profile data described in section 5).
            </li>
            <li>
              <strong>Automated technologies:</strong> as you interact with the
              Service, we may automatically collect Technical and Usage Data via
              cookies, log files and similar technologies (see section 9).
            </li>
            <li>
              <strong>Third parties:</strong> analytics providers and
              infrastructure partners who provide us with aggregated usage
              information.
            </li>
          </ul>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            8. How We Use Your Data and Our Legal Bases
          </h2>
          <p className="mb-4">
            We will only process your personal data where we have a lawful basis
            to do so. Under the GDPR (Article 6) and the PDPA (section 14), our
            purposes and corresponding bases are:
          </p>
          <ul className="list-disc pl-6 space-y-2 marker:text-primary">
            <li>
              <strong>Registering and authenticating your account</strong>{" "}
              (including Google Sign-In) — necessary for the performance of a
              contract with you.
            </li>
            <li>
              <strong>Providing, operating and supporting the Service</strong> —
              necessary for the performance of a contract with you.
            </li>
            <li>
              <strong>
                Communicating with you about your account, billing and support
              </strong>{" "}
              — necessary for the performance of a contract, or legitimate
              interests (to manage our customer relationship).
            </li>
            <li>
              <strong>Improving, monitoring and securing the Service</strong> —
              legitimate interests (to keep the Service secure, reliable and
              improved), and to comply with legal obligations.
            </li>
            <li>
              <strong>Detecting and preventing fraud and misuse</strong> —
              legitimate interests, and compliance with legal obligations.
            </li>
            <li>
              <strong>Sending marketing where you have opted in</strong> — your
              consent, which you may withdraw at any time.
            </li>
            <li>
              <strong>
                Complying with applicable laws, court orders and regulatory
                requests
              </strong>{" "}
              — compliance with a legal obligation.
            </li>
          </ul>
          <p className="mt-4">
            Where we rely on consent as a basis, you may withdraw it at any time
            by contacting us at
            <a
              href="mailto:info@inzeedo.lk"
              className="text-primary hover:underline ml-1"
            >
              info@inzeedo.lk
            </a>
            , without affecting the lawfulness of processing carried out before
            withdrawal.
          </p>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            9. Cookies and Similar Technologies
          </h2>
          <p className="mb-3">
            We use cookies and similar technologies (local storage, session
            storage) to keep you signed in, remember your preferences, and
            understand how the Service is used.
          </p>
          <ul className="list-disc pl-6 space-y-2 marker:text-primary">
            <li>
              <strong>Strictly necessary cookies:</strong> required for login
              and core functionality. These cannot be disabled.
            </li>
            <li>
              <strong>Preference cookies:</strong> remember choices such as
              theme (light/dark), language and layout.
            </li>
            <li>
              <strong>Analytics cookies:</strong> help us understand aggregate
              usage so we can improve the Service.
            </li>
            <li>
              <strong>Authentication tokens:</strong> secure session identifiers
              that keep you signed in safely.
            </li>
          </ul>
          <p className="mt-4">
            You can control cookies through your browser settings. Blocking all
            cookies may prevent you from signing in to or using parts of the
            Service. We do not use cookies to serve advertising to you.
          </p>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            10. Sharing and Disclosure
          </h2>
          <p className="mb-3">
            We do <strong>not</strong> sell your personal data. We disclose
            personal data only to the following categories of recipients, and
            only where a lawful basis exists:
          </p>
          <ul className="list-disc pl-6 space-y-2 marker:text-primary">
            <li>
              <strong>Service providers:</strong> hosting and infrastructure
              providers, email delivery providers, and analytics providers that
              operate on our behalf under data-processing agreements.
            </li>
            <li>
              <strong>Google:</strong> for the authentication and Workspace
              features described in sections 5 and 6.
            </li>
            <li>
              <strong>Professional advisers:</strong> legal, accounting and
              audit advisers, subject to confidentiality.
            </li>
            <li>
              <strong>Authorities:</strong> regulators, courts or
              law-enforcement bodies, when we are legally obliged to disclose.
            </li>
            <li>
              <strong>Business transfers:</strong> if we are involved in a
              merger, acquisition or sale of assets, personal data may be
              transferred subject to appropriate safeguards and notice.
            </li>
          </ul>
          <p className="mt-4">
            Where we engage data processors, we require them to process data
            only on our documented instructions, to keep it confidential, and to
            implement appropriate technical and organisational measures.
          </p>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            11. International Data Transfers
          </h2>
          <p className="mb-4">
            Inzeedo is based in Sri Lanka. Your personal data is processed
            principally in Sri Lanka. Where we or our processors transfer
            personal data outside Sri Lanka or to a country outside the EEA, we
            ensure appropriate safeguards are in place, such as:
          </p>
          <ul className="list-disc pl-6 space-y-2 marker:text-primary">
            <li>
              Standard Contractual Clauses (SCCs) adopted by the European
              Commission, and
            </li>
            <li>
              Equivalent safeguards recognised under section 26 of the Sri Lanka
              PDPA for cross-border transfers.
            </li>
          </ul>
          <p>
            You may request a copy of the safeguards in place by contacting us
            at
            <a
              href="mailto:info@inzeedo.lk"
              className="text-primary hover:underline ml-1"
            >
              info@inzeedo.lk
            </a>
            .
          </p>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            12. Data Retention
          </h2>
          <p className="mb-3">
            We retain personal data only for as long as necessary for the
            purposes set out in this policy, subject to legal, accounting and
            reporting requirements. Our retention periods are:
          </p>
          <ul className="list-disc pl-6 space-y-2 marker:text-primary">
            <li>
              <strong>Account and authentication data:</strong> for the lifetime
              of your account, and until deleted by you or at account closure.
            </li>
            <li>
              <strong>Transactional and business records:</strong> for the
              duration of the relevant business relationship, plus any statutory
              retention period applicable to financial and tax records.
            </li>
            <li>
              <strong>Technical and usage data:</strong> for up to 24 months,
              unless required longer for security or legal reasons.
            </li>
            <li>
              <strong>Marketing communications data:</strong> until you
              unsubscribe or withdraw consent.
            </li>
            <li>
              <strong>Data subject request records:</strong> as required to
              demonstrate compliance with the PDPA and GDPR.
            </li>
          </ul>
          <p className="mt-4">
            When the purpose for processing is fulfilled and no legal obligation
            requires continued retention, we delete or irreversibly anonymise
            the data. On account closure we delete or anonymise your personal
            data within a reasonable period.
          </p>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            13. Security of Your Data
          </h2>
          <p className="mb-3">
            We implement appropriate technical and organisational measures to
            protect personal data against accidental or unlawful destruction,
            loss, alteration, and unauthorised disclosure or access. These
            include:
          </p>
          <ul className="list-disc pl-6 space-y-2 marker:text-primary">
            <li>
              Encryption in transit (TLS/HTTPS) and at rest for stored data.
            </li>
            <li>
              Hashed and salted storage of credentials, never stored in plain
              text.
            </li>
            <li>
              Role-based access controls so users only see data their
              permissions allow.
            </li>
            <li>
              Access limited to personnel with a business need, subject to
              confidentiality obligations.
            </li>
            <li>Secure session management and authentication mechanisms.</li>
            <li>Regular monitoring and review of our security measures.</li>
          </ul>
          <p>
            No method of transmission over the internet is 100% secure. While we
            strive to protect personal data, we cannot guarantee absolute
            security, and you should take reasonable steps to protect your login
            credentials.
          </p>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            14. Data Breach Management
          </h2>
          <p className="mb-4">
            In the event of a personal-data breach that risks your rights and
            freedoms, we will:
          </p>
          <ul className="list-disc pl-6 space-y-2 marker:text-primary">
            <li>
              Notify the applicable supervisory authority without undue delay,
              in accordance with Article 33 GDPR and section 35 of the Sri Lanka
              PDPA, where required.
            </li>
            <li>
              Notify you where the breach is likely to result in a high risk to
              your rights and freedoms, without undue delay (Article 34 GDPR).
            </li>
            <li>
              Contain, assess and remediate the breach and document the facts,
              effects and remedial measures taken.
            </li>
          </ul>
          <p className="mt-4">
            If you become aware of any suspected data compromise, please contact
            us at
            <a
              href="mailto:info@inzeedo.lk"
              className="text-primary hover:underline ml-1"
            >
              info@inzeedo.lk
            </a>
            immediately.
          </p>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            15. Your Rights
          </h2>
          <p className="mb-3">
            Subject to applicable law, you have the following rights in respect
            of your personal data. Under the GDPR and the Sri Lanka PDPA, the
            rights are broadly aligned:
          </p>
          <ul className="list-disc pl-6 space-y-2 marker:text-primary">
            <li>
              <strong>Right of access:</strong> to obtain confirmation that we
              process your data and a copy of it.
            </li>
            <li>
              <strong>Right to rectification:</strong> to correct inaccurate or
              incomplete personal data.
            </li>
            <li>
              <strong>
                Right to erasure (&quot;right to be forgotten&quot;):
              </strong>{" "}
              to request deletion of your personal data where there is no lawful
              basis to retain it.
            </li>
            <li>
              <strong>Right to restriction of processing:</strong> to ask us to
              limit how we use your data in certain circumstances.
            </li>
            <li>
              <strong>Right to data portability:</strong> to receive the data
              you provided in a structured, machine-readable format and to
              transmit it to another controller.
            </li>
            <li>
              <strong>Right to object:</strong> to object to processing based on
              legitimate interests or to direct marketing, at any time.
            </li>
            <li>
              <strong>Right to withdraw consent:</strong> where processing is
              based on consent.
            </li>
            <li>
              <strong>
                Right not to be subject to automated decision-making:
              </strong>{" "}
              where it produces legal or similarly significant effects (see
              section 17).
            </li>
            <li>
              <strong>Right to complain:</strong> to lodge a complaint with a
              supervisory authority (see section 22).
            </li>
          </ul>
          <p className="mt-4">
            To exercise any of these rights, contact us at
            <a
              href="mailto:info@inzeedo.lk"
              className="text-primary hover:underline ml-1"
            >
              info@inzeedo.lk
            </a>
            . We will respond within one month of receipt, which may be extended
            by two further months where requests are complex or numerous. We may
            ask you to verify your identity before acting on a request, and we
            will not charge a fee unless the request is manifestly unfounded or
            excessive.
          </p>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            16. Children&apos;s Privacy
          </h2>
          <p className="mb-4">
            The Service is intended for business use and is not directed at
            children. Under the PDPA, the age of consent is 18 years; under the
            GDPR it is 16 years (or lower in some Member States). We do not
            knowingly collect personal data from anyone under the applicable age
            of consent.
          </p>
          <p>
            If you believe that a minor has provided us with personal data,
            please contact us at
            <a
              href="mailto:info@inzeedo.lk"
              className="text-primary hover:underline ml-1"
            >
              info@inzeedo.lk
            </a>
            so that we can delete the data.
          </p>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            17. Automated Decision-Making and Profiling
          </h2>
          <p>
            We do not make decisions that produce legal or similarly significant
            effects concerning you based solely on automated processing or
            profiling. If we ever introduce such processing, we will inform you
            and provide you with the right to obtain human intervention, to
            express your point of view and to contest the decision, in
            accordance with the GDPR and the PDPA.
          </p>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            18. Marketing and Communications
          </h2>
          <p className="mb-4">
            We may send you service messages (e.g., account, billing and
            security notices) that you cannot opt out of while your account is
            active. We send marketing communications only where you have opted
            in, and every marketing message includes a simple way to
            unsubscribe. You may opt out at any time by clicking the unsubscribe
            link or contacting us.
          </p>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            19. Do-Not-Track Signals
          </h2>
          <p>
            Some browsers allow you to send a &quot;Do Not Track&quot; (DNT)
            signal. Because there is not yet a common standard for how websites
            should respond to DNT signals, we currently do not respond to DNT
            headers; however, you can control the cookies and analytics we use
            as described in section 9.
          </p>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            20. Third-Party Links
          </h2>
          <p>
            The Service may contain links to third-party websites (including
            Google&apos;s account permissions and policy pages). We are not
            responsible for the privacy practices of those websites, which are
            governed by their own policies. We encourage you to read the privacy
            policy of every site you visit.
          </p>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            21. Changes to This Policy
          </h2>
          <p className="mb-3">
            We may update this Privacy Policy from time to time. When we make
            material changes, we will post the updated policy on this page and
            update the &quot;Last updated&quot; date above. Where changes are
            significant, we may notify you through the Service or by email.
          </p>
          <p>
            Your continued use of the Service after the revised policy takes
            effect constitutes acceptance of the revised policy. We encourage
            you to review this page periodically.
          </p>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            22. Complaints and Supervisory Authorities
          </h2>
          <p className="mb-4">
            You have the right to lodge a complaint with the relevant
            supervisory authority. For data subjects in Sri Lanka, the relevant
            authority is the{" "}
            <strong>Sri Lanka National Data Protection Authority</strong>. For
            data subjects in the European Union, you may lodge a complaint with
            the supervisory authority in your Member State of residence or of
            the place of an alleged infringement.
          </p>
          <p className="mb-4">
            Sri Lanka — National Data Protection Authority:
            <a
              href="https://www.dataprotection.lk"
              className="text-primary hover:underline ml-1"
              target="_blank"
              rel="noopener noreferrer"
            >
              dataprotection.lk
            </a>
          </p>
          <p>
            We ask that you contact us first at
            <a
              href="mailto:info@inzeedo.lk"
              className="text-primary hover:underline ml-1"
            >
              info@inzeedo.lk
            </a>
            so we have the opportunity to resolve any concerns before you
            approach an authority.
          </p>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            23. Contact Us
          </h2>
          <ul className="list-disc pl-6 space-y-2 marker:text-primary">
            <li>
              <strong>Data Controller:</strong> Inzeedo
            </li>
            <li>
              <strong>Address:</strong> 670/A, Ahamed Road, SM-14, Sri Lanka
            </li>
            <li>
              <strong>Service:</strong> {BRAND.productName} — pos.inzeedo.lk
            </li>
            <li>
              <strong>Email:</strong>{" "}
              <a
                href="mailto:info@inzeedo.lk"
                className="text-primary hover:underline"
              >
                info@inzeedo.lk
              </a>
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}
