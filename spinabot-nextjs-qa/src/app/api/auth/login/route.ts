import { syncUserToConvex } from "@/lib/sync-convex-user";
import { syncUserToPrisma } from "@/lib/sync-prisma-user";
import { syncUserToPolar } from "@/lib/sync-polar-user";

const AUTH_API =
  process.env.NEXT_PUBLIC_AUTH_API_BASE ||
  "https://dev-auth-keyclock-api-202915607304.us-central1.run.app";

export async function POST(req: Request) {
  const { email, password } = await req.json();

  console.log("Login attempt for:", email);

  const res = await fetch(`${AUTH_API}/auth/email/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  const data = await res.json();

  console.log("Keycloak response status:", res.status);
  console.log("Keycloak response data:", data);

  if (!res.ok) {
    console.error("Login failed:", data.message);
    return Response.json({ error: data.message || "Login failed" }, { status: 400 });
  }

  // Sync user to Convex, Prisma, and Polar (non-blocking)
  syncUserToConvex(email).catch(console.error);
  syncUserToPrisma(email).catch(console.error);
  syncUserToPolar(email, data.name).catch(console.error);

  // Set HttpOnly cookies
  const response = Response.json({ ok: true });

  response.headers.append(
    "Set-Cookie",
    `access_token=${data.access_token}; HttpOnly; Secure; SameSite=Lax; Path=/`
  );

  response.headers.append(
    "Set-Cookie",
    `refresh_token=${data.refresh_token}; HttpOnly; Secure; SameSite=Lax; Path=/`
  );

  response.headers.append(
    "Set-Cookie",
    `email=${encodeURIComponent(email)}; Secure; SameSite=Lax; Path=/`
  );

  return response;
}
