import { BRAND } from "@/config/brand";

export const metadata = {
  title: "Terms and Conditions",
  description: `Terms and Conditions governing access to and use of the ${BRAND.productName} Learning Management System.`,
  alternates: {
    canonical: "/terms-and-conditions",
  },
};

const LAST_UPDATED = "September 13, 2026";

export default function TermsAndConditions() {
  return (
    <div className="container mx-auto px-4 py-12 max-w-4xl min-h-screen">
      <div className="mb-8 border-b pb-6">
        <h1 className="text-4xl font-bold tracking-tight text-primary mb-2">
          Terms and Conditions
        </h1>
        <p className="text-muted-foreground text-lg">
          {BRAND.productName} (pos.inzeedo.lk)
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
            By accessing or using the {BRAND.productName} web application
            (pos.inzeedo.lk), you agree to be bound by these Terms and
            Conditions. If you disagree with any part of these terms, you may
            not access the service. These terms apply to all visitors, users,
            and others who access or use the Service.
          </p>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            2. User Accounts
          </h2>
          <p className="mb-3">
            When you create an account with us, you must provide us with
            information that is accurate, complete, and current at all times.
            Failure to do so constitutes a breach of the Terms, which may result
            in immediate termination of your account on our Service.
          </p>
          <ul className="list-disc pl-6 space-y-2 marker:text-primary">
            <li>
              You are responsible for safeguarding the password that you use to
              access the Service.
            </li>
            <li>
              You must notify us immediately upon becoming aware of any breach
              of security or unauthorized use of your account.
            </li>
          </ul>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            3. Sign in with Google
          </h2>
          <p className="mb-3">
            You may register or sign in using your Google account. By doing so,
            you confirm that the Google account belongs to you and that the
            profile information shared with us (name, email address and profile
            picture) is accurate.
          </p>
          <ul className="list-disc pl-6 space-y-2 marker:text-primary">
            <li>
              Your Google sign-in is subject to Google&apos;s own Terms of
              Service and Privacy Policy in addition to ours.
            </li>
            <li>
              You may disconnect your Google account at any time from your
              Google account permissions page; you will then need another
              sign-in method to access the Service.
            </li>
            <li>
              How we handle the data received from Google is described in our
              Privacy Policy.
            </li>
          </ul>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            4. Google Workspace Integrations
          </h2>
          <p>
            Certain features of {BRAND.productName} may require you to
            authenticate with your Google account (e.g., uploading files to
            Google Drive). By using these integrations, you agree to grant us
            the necessary permissions to perform these actions on your behalf.
            We strictly adhere to our Privacy Policy regarding the handling of
            any data obtained through these APIs.
          </p>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            5. Acceptable Use
          </h2>
          <p className="mb-3">You agree not to use the Service:</p>
          <ul className="list-disc pl-6 space-y-2 marker:text-primary">
            <li>
              In any way that violates any applicable national or international
              law or regulation.
            </li>
            <li>
              For the purpose of exploiting, harming, or attempting to exploit
              or harm minors in any way.
            </li>
            <li>
              To transmit, or procure the sending of, any advertising or
              promotional material, including any &quot;junk mail&quot;,
              &quot;chain letter,&quot; &quot;spam,&quot; or any other similar
              solicitation.
            </li>
            <li>
              To impersonate or attempt to impersonate the Company, a Company
              employee, another user, or any other person or entity.
            </li>
          </ul>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            6. Termination
          </h2>
          <p>
            We may suspend or terminate your account immediately, without prior
            notice, if you breach these Terms or use the Service in a manner
            that exposes us to legal liability or disrupts other users. Upon
            termination, your right to use the Service will cease immediately.
          </p>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            7. Disclaimer and Limitation of Liability
          </h2>
          <p className="mb-3">
            The Service is provided on an &quot;AS IS&quot; and &quot;AS
            AVAILABLE&quot; basis. {BRAND.productName} makes no representations
            or warranties of any kind, express or implied, as to the operation
            of their services, or the information, content or materials included
            therein.
          </p>
          <p>
            In no event shall {BRAND.productName}, nor its directors, employees,
            partners, agents, suppliers, or affiliates, be liable for any
            indirect, incidental, special, consequential or punitive damages,
            including without limitation, loss of profits, data, use, goodwill,
            or other intangible losses, resulting from your access to or use of
            or inability to access or use the Service.
          </p>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            8. Governing Law
          </h2>
          <p>
            These Terms shall be governed by and construed in accordance with
            the laws of Sri Lanka, without regard to its conflict of law
            provisions.
          </p>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            9. Changes to Terms
          </h2>
          <p>
            We reserve the right, at our sole discretion, to modify or replace
            these Terms at any time. By continuing to access or use our Service
            after those revisions become effective, you agree to be bound by the
            revised terms.
          </p>
        </section>

        <section className="bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border">
          <h2 className="text-2xl font-semibold mb-4 text-primary">
            10. Contact Us
          </h2>
          <p>
            If you have any questions about these Terms, please contact us at
            <a
              href="mailto:info@inzeedo.lk"
              className="text-primary hover:underline ml-1"
            >
              info@inzeedo.lk
            </a>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
