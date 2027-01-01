import { BRAND } from "@/config/brand";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Forgot Password? Reset Your Account",
  description: `Forgot your ${BRAND.productName} password? Enter your account email to receive a secure, one-time password reset link and regain access to your institute workspace.`,
  keywords: [
    "forgot password",
    "LMS password reset",
    "reset password link",
    "account recovery",
    "student portal help",
  ],
  path: "/forgot-password",
  noIndex: true,
});

export default function ForgotPasswordLayout({ children }) {
  return children;
}
