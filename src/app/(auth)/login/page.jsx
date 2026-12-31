import LoginPage from "@/components/login/login";
import { BRAND } from "@/config/brand";

const Login = () => {
  return <LoginPage />;
};
export default Login;

export const metadata = {
  title: "Sign In",
  description: `Sign in to ${BRAND.productName} to manage admissions, courses, students, fees, exams, and certificates.`,
  robots: {
    index: false,
    follow: false,
  },
};
