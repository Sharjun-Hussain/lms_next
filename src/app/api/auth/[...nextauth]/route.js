import { headers } from "next/headers";
import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { SIGN_IN_ERRORS } from "@/lib/signInErrors";

// Inside Docker, API_INTERNAL_URL points directly to the API over the shared
// private network (faster, avoids hairpin NAT, and keeps X-Client-IP trusted).
const SERVER_API_BASE =
  process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_BASE_URL;

/**
 * The backend stamps every session with the caller's user-agent and IP, but
 * sign-in and token refresh happen HERE, on the server — where the only
 * user-agent is Node's `node`. Without forwarding the browser's identity,
 * every entry in the Active Sessions list reads "Browser · Unknown device"
 * and shows the Next server's IP instead of the user's machine.
 *
 * The context is read from the incoming request and carried on the NextAuth
 * JWT, so the hourly refresh (which runs long after the original request is
 * gone) still knows which browser it belongs to.
 */
async function readClientContext(fallbackHeaders) {
  let incoming = null;
  try {
    incoming = await headers();
  } catch {
    incoming = null; // not in a request scope — use whatever we were handed
  }

  const pick = (name) => {
    if (incoming?.get) {
      const value = incoming.get(name);
      if (value) return value;
    }
    if (!fallbackHeaders) return null;
    if (typeof fallbackHeaders.get === "function") {
      return fallbackHeaders.get(name) || null;
    }
    const value = fallbackHeaders[name] ?? fallbackHeaders[name.toLowerCase()];
    return typeof value === "string" && value ? value : null;
  };

  // Left-most entry is the original client once proxies append to the chain.
  const clientIp =
    (pick("x-forwarded-for") || "").split(",")[0].trim() || pick("x-real-ip");

  return {
    userAgent: pick("user-agent") || null,
    clientIp: clientIp || null,
  };
}

/** Fresh request context merged over what the token already carries. */
function mergeClientContext(stored, fresh) {
  return {
    userAgent: fresh?.userAgent || stored?.userAgent || null,
    clientIp: fresh?.clientIp || stored?.clientIp || null,
  };
}

/**
 * Headers the backend needs to record the real device and client IP.
 *
 * The IP goes out as X-Client-IP, NOT X-Forwarded-For: XFF is rewritten by
 * every proxy in the chain and would collide with the hop-count semantics of
 * Express `trust proxy`. X-Client-IP is an application-level claim the backend
 * only honours when the request arrives from our own Next server.
 */
function backendHeaders(client) {
  const outgoing = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  if (client?.userAgent) outgoing["User-Agent"] = client.userAgent;
  if (client?.clientIp) outgoing["X-Client-IP"] = client.clientIp;
  return outgoing;
}

/**
 * Takes a token, and returns a new token with updated
 * `accessToken` and `accessTokenExpires`. If an error occurs,
 * returns the old token and an error property
 */
async function refreshAccessToken(token) {
  try {
    const url = `${SERVER_API_BASE}/auth/refresh`;
    const client = mergeClientContext(token.client, await readClientContext());
    const response = await fetch(url, {
      method: "POST",
      headers: backendHeaders(client),
      body: JSON.stringify({
        refresh_token: token.refreshToken,
      }),
    });

    const refreshedTokens = await response.json();

    if (!response.ok || refreshedTokens.status !== "success") {
      throw refreshedTokens;
    }

    return {
      ...token,
      client,
      accessToken: refreshedTokens.data.auth_token,
      accessTokenExpires: Date.now() + 60 * 60 * 1000, // Access tokens are 1h usually
      refreshToken: refreshedTokens.data.refresh_token ?? token.refreshToken,
    };
  } catch (error) {
    console.error("RefreshAccessTokenError", error);

    return {
      ...token,
      error: "RefreshAccessTokenError",
    };
  }
}

// Errors the login page knows how to explain.
const isShown = (error) => Object.hasOwn(SIGN_IN_ERRORS, error.message);

export const authOptions = {
  session: {
    strategy: "jwt",
    maxAge: parseInt(process.env.NEXTAUTH_SESSION_MAX_AGE || "2592000"), // 30 days
    updateAge: parseInt(process.env.NEXTAUTH_SESSION_UPDATE_AGE || "3600"),
  },

  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        index_number: { label: "Index Number", type: "text" },
        institute_code: { label: "School Code", type: "text" },
        password: { label: "Password", type: "password" },
      },

      async authorize(credentials, req) {
        try {
          const apiUrl = `${SERVER_API_BASE}/auth/login`;
          console.log(`[NextAuth] Attempting login at: ${apiUrl}`);

          // Forward the browser's user-agent + client IP so the backend stores
          // a real device label instead of "Browser · Unknown device".
          const client = await readClientContext(req?.headers);

          const payload = credentials?.index_number
            ? {
                index_number: credentials.index_number,
                institute_code: credentials.institute_code || undefined,
                password: credentials.password,
              }
            : {
                email: credentials.email,
                password: credentials.password,
              };

          const res = await fetch(apiUrl, {
            method: "POST",
            headers: backendHeaders(client),
            body: JSON.stringify(payload),
          });

          if (!res.ok) {
            const errorText = await res.text();
            console.error(
              `[NextAuth] Login failed. Status: ${res.status}. Body: ${errorText}`,
            );
            try {
              const parsed = JSON.parse(errorText);
              const reason = parsed?.errors?.code;
              if (Object.hasOwn(SIGN_IN_ERRORS, reason ?? ""))
                throw new Error(reason);
            } catch (e) {
              if (isShown(e)) throw e;
            }
            return null;
          }

          const responseData = JSON.parse(await res.text());
          const user = responseData.data.user;
          const accessToken = responseData.data.auth_token;
          const refreshToken = responseData.data.refresh_token;

          return {
            id: user.id,
            name: user.name,
            email: user.email,
            profileImage: user.profile_image,
            isSuperAdmin: Boolean(responseData.data.is_super_admin ?? user.is_super_admin),
            activeInstituteId: responseData.data.active_institute_id || user.active_institute_id || null,
            activeInstitute: responseData.data.active_institute || user.active_institute || null,
            institutes: responseData.data.institutes || user.institutes || [],
            accessToken,
            refreshToken,
          };
        } catch (error) {
          if (isShown(error)) throw error;
          console.error("[NextAuth] Authorize exception:", error.message);
          return null;
        }
      },
    }),
  ],

  callbacks: {
    async signIn() {
      return true;
    },

    async jwt({ token, user, trigger, session }) {
      // Keep the browser's identity on the token: every backend call below
      // (and the hourly refresh) must look like the user's device, not Node.
      const client = mergeClientContext(
        token.client,
        await readClientContext(),
      );
      token.client = client;

      if (trigger === "update" && session) {
        if (session.name) token.user.name = session.name;
        if (session.image !== undefined) token.user.image = session.image;
        if (session.profileImage !== undefined) token.user.image = session.profileImage;
        if (session.accessToken) token.accessToken = session.accessToken;
        if (session.activeInstituteId !== undefined) {
          token.user.active_institute_id = session.activeInstituteId;
        }
        if (session.activeInstitute !== undefined) {
          token.user.active_institute = session.activeInstitute;
          token.user.organization = session.activeInstitute;
          token.user.organization_id = session.activeInstitute?.id || null;
        }
        if (Array.isArray(session.institutes)) {
          token.user.institutes = session.institutes;
        }
        if (Array.isArray(session.roles)) {
          token.user.roles = session.roles;
        }
        if (Array.isArray(session.permissions)) {
          token.user.permissions = session.permissions;
        }
        return token;
      }

      // Initial Credentials Sign in
      if (user) {
        token.accessToken = user.accessToken;
        token.refreshToken = user.refreshToken;
        token.accessTokenExpires = Date.now() + 60 * 60 * 1000; // 1 hour
        token.user = {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.profileImage,
          is_super_admin: Boolean(user.isSuperAdmin),
          active_institute_id: user.activeInstituteId || null,
          active_institute: user.activeInstitute || null,
          institutes: user.institutes || [],
          accessToken: user.accessToken,
        };

        // Fetch roles & permissions from the /me endpoint (scoped to active institute)
        try {
          const meHeaders = {
            Authorization: `Bearer ${user.accessToken}`,
            Accept: "application/json",
          };
          if (user.activeInstituteId) {
            meHeaders["X-Institute-Id"] = user.activeInstituteId;
          }
          const res = await fetch(`${SERVER_API_BASE}/auth/me`, {
            headers: meHeaders,
          });

          if (res.ok) {
            const data = await res.json();
            if (data.status === "success" && data.data?.user) {
              const userData = data.data.user;
              const permissions = new Set();
              if (userData.roles) {
                userData.roles.forEach((role) => {
                  if (role.permissions) {
                    role.permissions.forEach((p) => {
                      permissions.add(p.name);
                    });
                  }
                });
              }

              const activeInst = data.data.active_institute || userData.active_institute || user.activeInstitute || null;
              token.user = {
                ...token.user,
                is_super_admin: Boolean(data.data.is_super_admin ?? userData.is_super_admin ?? user.isSuperAdmin),
                roles: (userData.roles || []).map((r) => r.name),
                permissions: Array.from(permissions),
                active_institute_id: activeInst?.id || user.activeInstituteId || null,
                active_institute: activeInst,
                institutes: data.data.institutes || userData.institutes || user.institutes || [],
                organization_id: activeInst?.id || null,
                organization: activeInst,
                branches: [],
              };
            }
          }
        } catch (error) {
          console.error("Error fetching user permissions:", error);
        }
      }

      // Return previous token if the access token has not expired yet
      if (token.accessTokenExpires && Date.now() < token.accessTokenExpires) {
        return token;
      }

      // If there's no refreshToken, return token
      if (!token.refreshToken) {
        return token;
      }

      // Access token has expired, try to update it
      return refreshAccessToken(token);
    },

    async session({ session, token }) {
      session.accessToken = token.accessToken;
      session.refreshToken = token.refreshToken; // ← expose so logout can revoke it
      session.user = {
        ...token.user,
        accessToken: token.accessToken,
      };
      session.error = token.error;

      return session;
    },
  },

  pages: {
    signIn: "/login",
  },
};

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };
