import { BRAND } from "@/config/brand";

export const metadata = {
  title: "Verify Certificate",
  description: `Verify the authenticity of an official certificate issued by ${BRAND.productName}.`,
  robots: {
    index: false,
    follow: false,
  },
};

export default function VerifyCertificateLayout({ children }) {
  return children;
}

