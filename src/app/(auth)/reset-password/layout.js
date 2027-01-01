import { BRAND } from "@/config/brand";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Reset Your Password",
  description: `Choose a new password for your ${BRAND.productName} account using your secure reset link. Protect your institute workspace with a strong password.`,
  keywords: [
    "reset password",
    "LMS password reset",
    "new password",
    "account security",
    "secure sign in",
  ],
  path: "/reset-password",
  noIndex: true,
});

export default function ResetPasswordLayout({ children }) {
  return children;
}
