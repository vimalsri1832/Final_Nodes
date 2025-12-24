import { cookies } from "next/headers";
import { NextRequest } from "next/server";

const AUTH_API_BASE =
  process.env.AUTH_API_BASE ||
  "https://dev-auth-keyclock-api-202915607304.us-central1.run.app";

/* -------------------------------------------------- */
/* HELPERS */
/* -------------------------------------------------- */
function decodeExp(token: string): number | null {
  try {
    const [, payload] = token.split(".");
    const decoded = JSON.parse(
      Buffer.from(payload, "base64").toString()
    );
    return decoded.exp ? decoded.exp * 1000 : null;
  } catch {
    return null;
  }
}

function isExpired(token: string, bufferMs = 30_000) {
  const exp = decodeExp(token);
  if (!exp) return true;
  return Date.now() >= exp - bufferMs;
}

/* -------------------------------------------------- */
/* SESSION HANDLER */
/* -------------------------------------------------- */
export async function GET(req: NextRequest) {
  const cookieStore = await cookies();

  const accessToken = cookieStore.get("access_token")?.value;
  const refreshToken =  cookieStore.get("refresh_token")?.value;
  const email = cookieStore.get("email")?.value;

  if (!email || !refreshToken) {
    return Response.json({ session: null }, { status: 200 });
  }

  let validAccessToken = accessToken;

  /* --------------------------------------------------
     🔥 REFRESH IF NEEDED
  -------------------------------------------------- */
  if (!accessToken || isExpired(accessToken)) {
    try {
      const res = await fetch(`${AUTH_API_BASE}/auth/tokens/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
        cache: "no-store",
      });

      if (!res.ok) {
        return Response.json({ session: null }, { status: 200 });
      }

      const data = await res.json();

      validAccessToken = data.access_token;

      // 🔐 Update access token cookie
      cookieStore.set("access_token", data.access_token, {
        httpOnly: true,
        secure: true,
        sameSite: "lax",
        path: "/",
        maxAge: data.expires_in,
      });

      // 🔁 Rotate refresh token if provided
      if (data.refresh_token) {
        cookieStore.set("refresh_token", data.refresh_token, {
          httpOnly: true,
          secure: true,
          sameSite: "lax",
          path: "/",
          maxAge: 30 * 24 * 60 * 60, // 30 days
        });
      }
    } catch {
      return Response.json({ session: null }, { status: 200 });
    }
  }

  /* --------------------------------------------------
     ✅ ALWAYS RETURN VALID TOKEN
  -------------------------------------------------- */
  return Response.json({
    session: {
      user: {
        id: email,
        email,
        name: email.split("@")[0],
        image: null,
        emailVerified: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      token: validAccessToken,
    },
  });
}
