import { NextRequest } from "next/server";

const AUTH_API =
  process.env.NEXT_PUBLIC_AUTH_API_BASE ||
  "https://dev-auth-keyclock-api-202915607304.us-central1.run.app";

export async function POST(req: NextRequest) {
  const { email, verificationCode, newPassword } = await req.json();

  console.log("Reset password attempt:", { email, verificationCode: verificationCode ? "***" : undefined });

  const res = await fetch(`${AUTH_API}/auth/email/reset-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, verificationCode, newPassword }),
  });

  const data = await res.json();

  console.log("Keycloak reset response:", { status: res.status, data });

  if (!res.ok || data.status === "error") {
    return Response.json(
      { error: data.message || "Failed to reset password" },
      { status: 400 }
    );
  }

  return Response.json({ message: data.message, status: data.status });
}
