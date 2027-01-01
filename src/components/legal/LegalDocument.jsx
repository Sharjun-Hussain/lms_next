import {
  ArrowRight,
  ArrowUpRight,
  Clock3,
  ListTree,
  Mail,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import motion from "@/components/design/lms-motion.module.css";
import { BRAND } from "@/config/brand";
import { cn } from "@/lib/utils";
import css from "./legal.module.css";

/** Highlighted note inside a legal section. */
export function LegalCallout({ icon: Icon = ShieldCheck, title, children }) {
  return (
    <div className={css.callout}>
      <span className={css.calloutIcon}>
        <Icon className="size-5" strokeWidth={1.9} aria-hidden="true" />
      </span>
      <div className={css.calloutText}>
        {title ? <p className={css.calloutTitle}>{title}</p> : null}
        {children}
      </div>
    </div>
  );
}

/** Compact definition grid for controller/contact details. */
export function LegalFacts({ items = [] }) {
  return (
    <dl className={css.facts}>
      {items.map((item) => {
        const FactIcon = item.icon;
        return (
          <div key={item.label} className={css.fact}>
            <dt>
              {FactIcon ? (
                <FactIcon
                  className={css.factIcon}
                  strokeWidth={1.9}
                  aria-hidden="true"
                />
              ) : null}
              {item.label}
            </dt>
            <dd>
              {item.href ? (
                <a href={item.href}>{item.value}</a>
              ) : (
                item.value
              )}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

/** Responsive data table with a sticky-looking first column header. */
export function LegalTable({ columns = [], rows = [] }) {
  return (
    <div className={css.tableWrap}>
      <table className={css.table}>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column} scope="col">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={String(row[0])}>
              {row.map((cell, cellIndex) =>
                cellIndex === 0 ? (
                  <th key={columns[cellIndex]} scope="row">
                    {cell}
                  </th>
                ) : (
                  <td key={columns[cellIndex]}>{cell}</td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Shared CoDesk-styled shell for public legal documents.
 * Server component: renders static hero, table of contents, staggered section
 * cards, JSON-LD and cross-links without client-side JavaScript.
 */
export default function LegalDocument({
  title,
  eyebrow,
  subtitle,
  icon: Icon,
  profile,
  appliesTo,
  highlights = [],
  sections = [],
  related,
  structuredData,
}) {
  const metaItems = [
    { label: "Last updated", value: profile.lastUpdated },
    { label: "Effective", value: profile.effectiveDate },
    { label: "Jurisdiction", value: profile.jurisdiction },
    { label: "Applies to", value: appliesTo },
  ];

  return (
    <div className={css.page}>
      {structuredData ? (
        <script
          type="application/ld+json"
          // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD structured data must be injected verbatim
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
      ) : null}

      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-12 pt-5 sm:px-6 lg:px-8">
        <header
          style={{ "--i": 0 }}
          className={cn(
            motion.in,
            "flex flex-wrap items-center justify-between gap-3",
          )}
        >
          <Link
            href="/"
            className={css.brand}
            aria-label={`${BRAND.productName} home`}
          >
            {/* biome-ignore lint/performance/noImgElement: a 7 KB static brand logo, no resizing needed */}
            <img src="/logo.svg" alt="" width="38" height="24" />
            <span>{BRAND.name}</span>
            <span className={css.brandDivider} aria-hidden="true" />
            <span className={css.brandSub}>Legal</span>
          </Link>

          <nav
            aria-label="Legal navigation"
            className="flex flex-wrap items-center gap-2"
          >
            <Link href="/l" className={css.navLink}>
              Enquire
            </Link>
            {related ? (
              <Link href={related.href} className={css.navLink}>
                {related.shortLabel || related.label}
              </Link>
            ) : null}
            <Link href="/login" className={css.signInLink}>
              Sign in
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </nav>
        </header>

        <section style={{ "--i": 1 }} className={cn(motion.in, css.heroShell)}>
          <div className="p-6 sm:p-8">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
              <div className="min-w-0 max-w-3xl">
                <div className="flex flex-wrap items-center gap-3">
                  <span className={css.heroIcon}>
                    <Icon
                      className="size-6"
                      strokeWidth={1.9}
                      aria-hidden="true"
                    />
                  </span>
                  <span className={css.heroEyebrow}>{eyebrow}</span>
                  <span className={css.heroBadge}>Public document</span>
                </div>

                <h1 className={css.heroTitle}>{title}</h1>
                <p className={css.heroSubtitle}>{subtitle}</p>

                <dl className={css.metaRow}>
                  {metaItems.map((item) => (
                    <div key={item.label} className={css.metaItem}>
                      <dt>{item.label}</dt>
                      <dd>{item.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              {related ? (
                <div className="flex shrink-0 flex-wrap gap-2 lg:flex-col">
                  <Link href="/login" className={css.primaryAction}>
                    Back to sign in
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                  <Link href={related.href} className={css.secondaryAction}>
                    {related.shortLabel || related.label}
                    <ArrowUpRight className="size-4" aria-hidden="true" />
                  </Link>
                </div>
              ) : null}
            </div>

            <div className={css.heroFoot}>
              <span>
                <ShieldCheck className="size-4" aria-hidden="true" />
                {profile.controllerName} · {profile.serviceHost}
              </span>
              <span>
                <Clock3 className="size-4" aria-hidden="true" />
                Last updated {profile.lastUpdated}
              </span>
            </div>
          </div>
        </section>

        {highlights.length > 0 ? (
          <div
            className={cn(
              css.highlights,
              "mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4",
            )}
          >
            {highlights.map((item, index) => {
              const ItemIcon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  style={{ "--i": index + 2 }}
                  className={cn(motion.in, css.highlightCard)}
                >
                  <span className="flex items-start justify-between gap-3">
                    <span className={css.highlightIcon}>
                      <ItemIcon
                        className="size-5"
                        strokeWidth={1.9}
                        aria-hidden="true"
                      />
                    </span>
                    <ArrowUpRight
                      className={css.highlightArrow}
                      aria-hidden="true"
                    />
                  </span>
                  <span>
                    <span className={css.highlightLabel}>{item.label}</span>
                    <span className={css.highlightTitle}>{item.title}</span>
                    <span className={css.highlightText}>
                      {item.description}
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        ) : null}

        <div className="mt-5 grid items-start gap-5 lg:grid-cols-[280px_minmax(0,1fr)] xl:grid-cols-[300px_minmax(0,1fr)]">
          <aside>
            <nav
              aria-label="On this page"
              style={{ "--i": 2 }}
              className={cn(
                motion.in,
                css.tocCard,
                "lg:sticky lg:top-6",
              )}
            >
              <div className={css.tocHeader}>
                <span className={css.tocHeading}>
                  <ListTree className="size-4" aria-hidden="true" />
                  On this page
                </span>
                <span className={css.tocCount}>{sections.length} sections</span>
              </div>

              <ol className={css.tocList}>
                {sections.map((section, index) => (
                  <li key={section.id}>
                    <a href={`#${section.id}`} className={css.tocLink}>
                      <span className={css.tocNumber}>
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span>{section.title}</span>
                    </a>
                  </li>
                ))}
              </ol>

              <div className={css.tocHelp}>
                <span className={css.tocHelpIcon}>
                  <Mail className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className={css.tocHelpTitle}>Questions about this page?</p>
                  <a
                    href={`mailto:${profile.supportEmail}`}
                    className={css.tocHelpLink}
                  >
                    {profile.supportEmail}
                  </a>
                </div>
              </div>
            </nav>
          </aside>

          <div className="min-w-0 space-y-4">
            {sections.map((section, index) => {
              const SectionIcon = section.icon;
              return (
                <section
                  key={section.id}
                  id={section.id}
                  style={{ "--i": Math.min(index + 2, 10) }}
                  className={cn(motion.in, css.sectionCard)}
                >
                  <div className={css.sectionHeader}>
                    <span className={css.sectionNumber}>
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h2 className={css.sectionTitle}>{section.title}</h2>
                      {section.summary ? (
                        <p className={css.sectionSummary}>{section.summary}</p>
                      ) : null}
                    </div>
                    {SectionIcon ? (
                      <span className={css.sectionIcon}>
                        <SectionIcon
                          className="size-[18px]"
                          strokeWidth={1.9}
                          aria-hidden="true"
                        />
                      </span>
                    ) : null}
                  </div>

                  <div className={css.prose}>{section.content}</div>
                </section>
              );
            })}
          </div>
        </div>

        <section
          style={{ "--i": 3 }}
          className={cn(motion.in, css.contactCard)}
        >
          <div className="relative flex flex-wrap items-center justify-between gap-5">
            <div className="flex min-w-0 items-start gap-4">
              <span className={css.contactIcon}>
                <ShieldCheck
                  className="size-6"
                  strokeWidth={1.9}
                  aria-hidden="true"
                />
              </span>
              <div className="min-w-0">
                <p className={css.contactEyebrow}>Need help?</p>
                <h2 className={css.contactTitle}>
                  {related?.ctaTitle || "Questions about this document?"}
                </h2>
                <p className={css.contactText}>
                  {related?.ctaText ||
                    "Contact our team for help with this policy or your account."}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap gap-2">
              <a
                href={`mailto:${profile.supportEmail}`}
                className={css.contactPrimary}
              >
                <Mail className="size-4" aria-hidden="true" />
                Contact support
              </a>
              {related ? (
                <Link href={related.href} className={css.contactSecondary}>
                  {related.shortLabel || related.label}
                  <ArrowUpRight className="size-4" aria-hidden="true" />
                </Link>
              ) : null}
            </div>
          </div>
        </section>

        <footer className={css.footer}>
          <p>
            &copy; {new Date().getFullYear()} {profile.controllerName}.{" "}
            {BRAND.productName} — {profile.serviceHost}.
          </p>
          <div className={css.footerLinks}>
            <Link href="/login">Sign in</Link>
            <Link href="/l">Enquire</Link>
            {related ? (
              <Link href={related.href}>
                {related.shortLabel || related.label}
              </Link>
            ) : null}
            <a href={`mailto:${profile.supportEmail}`}>Support</a>
          </div>
        </footer>
      </div>
    </div>
  );
}
