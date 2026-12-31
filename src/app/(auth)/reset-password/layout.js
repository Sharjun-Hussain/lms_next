import { BRAND } from "@/config/brand";

export const metadata = {
  title: "Reset Password",
  description: `Set a new secure password for your ${BRAND.productName} account and regain access to your dashboard.`,
  robots: {
    index: false,
    follow: false,
  },
};

export default function ResetPasswordLayout({ children }) {
  return children;
}
