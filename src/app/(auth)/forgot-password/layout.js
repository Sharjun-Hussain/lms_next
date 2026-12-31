import { BRAND } from "@/config/brand";

export const metadata = {
  title: "Forgot Password",
  description: `Recover access to your ${BRAND.productName} account. Request a secure password reset link by email.`,
  robots: {
    index: false,
    follow: false,
  },
};

export default function ForgotPasswordLayout({ children }) {
  return children;
}
