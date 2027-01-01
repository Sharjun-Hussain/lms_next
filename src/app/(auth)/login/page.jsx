import LoginPage from "@/components/login/login";
import { BRAND } from "@/config/brand";
import { buildMetadata } from "@/lib/seo";

const Login = () => {
  return <LoginPage />;
};
export default Login;

export const metadata = buildMetadata({
  title: `Sign In to Your ${BRAND.productName} Workspace`,
  description: `Sign in to your ${BRAND.productName} staff or student account to manage admissions, courses, batches, fees, exams, certificates, and Moodle sync.`,
  keywords: [
    "LMS login",
    "sign in",
    "learning management system login",
    "student portal login",
    "institute workspace",
    "staff dashboard",
  ],
  path: "/login",
  noIndex: true,
});
