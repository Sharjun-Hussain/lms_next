/** Why a login was refused. The server sends the code, never the text to show. */
export const SIGN_IN_ERRORS = {
  SCHOOL_CODE_REQUIRED:
    "More than one school uses this index number. Enter your school code.",
  PLAN_ENDED:
    "Your institute's plan has ended. Ask your institute's admin to log in and renew it.",
  ORG_OFF: "This institute's account is switched off. Please contact us.",
  ACCOUNT_OFF: "Your login is switched off. Ask your institute's admin.",
  GOOGLE_ONLY:
    "Your institute uses Google to log in. Go back and choose Google.",
  NETWORK: "Your institute does not allow logins from this network.",
  DISTRIBUTOR: "This login is for the Distributor App.",
  CHALLENGE_ENDED: "That took too long. Continue with Google again.",
};
