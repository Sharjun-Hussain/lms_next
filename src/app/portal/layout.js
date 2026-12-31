import { BRAND } from "@/config/brand";

export const metadata = {
  title: "Student Portal",
  description: `Access your enrolled courses, batch schedule, fee balance, and issued certificates on ${BRAND.productName}.`,
  robots: {
    index: false,
    follow: false,
  },
};

export default function PortalLayout({ children }) {
  return children;
}

