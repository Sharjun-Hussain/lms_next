import { LoaderIcon } from "lucide-react";
import React, { Suspense } from "react";
import LoginPage from "@/components/login/login";
import { BRAND, pageTitle } from "@/config/brand";

const Login = () => {
  return <LoginPage />;
};
export default Login;

export const metadata = {
  title: pageTitle("Login"),
  description: `Developed By : ${BRAND.companyLegalName}.`,
};
