import { NextRequest } from "next/server";

const AUTH_API =
  process.env.NEXT_PUBLIC_AUTH_API_BASE ||
  "https://dev-auth-keyclock-api-202915607304.us-central1.run.app";

export async function POST(req: NextRequest) {
  const { email } = await req.json();

  console.log("Forgot password request for:", email);

  const res = await fetch(`${AUTH_API}/auth/email/forgot-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });

  const data = await res.json();

  console.log("Keycloak forgot password response:", { status: res.status, data });

  // Handle 404 - endpoint not available on this server
  if (res.status === 404) {
    return Response.json(
      { 
        error: "Password reset is currently unavailable. Please contact support or wait for the feature to be deployed.",
        detail: "forgot-password endpoint not found on server"
      },
      { status: 503 } // Service Unavailable
    );
  }

  if (!res.ok || data.status === "error") {
    return Response.json(
      { error: data.message || "Failed to send reset code" },
      { status: 400 }
    );
  }

  return Response.json({ message: data.message, status: data.status });
}
