import { BRAND } from "@/config/brand";

const LAST_UPDATED_ISO = "2027-01-02";

export const LEGAL_PROFILE = Object.freeze({
  controllerName: BRAND.companyName || BRAND.companyLegalName || "Inzeedo",
  serviceHost: BRAND.domain || "lms.inzeedo.lk",
  supportEmail: BRAND.supportEmail || "info@inzeedo.lk",
  address: "670/A, Ahamed Road, SM-14, Sri Lanka",
  jurisdiction: "Sri Lanka",
  lastUpdated: "January 2, 2027",
  lastUpdatedIso: LAST_UPDATED_ISO,
  effectiveDate: "January 2, 2027",
});
