import { BRAND } from "@/config/brand";

export const metadata = {
  title: "Enquiry & Registration",
  description: `Enquire about courses and programs at ${BRAND.productName}. Submit your details and our admissions team will contact you.`,
  alternates: {
    canonical: "/l",
  },
  openGraph: {
    title: `Enquire & Register | ${BRAND.name}`,
    description: `Enquire about courses and programs at ${BRAND.productName}.`,
    url: "/l",
  },
};

export default function PublicLeadLayout({ children }) {
  return children;
}

