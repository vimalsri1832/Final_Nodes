import { NextRequest } from "next/server";

const AUTH_API =
  process.env.NEXT_PUBLIC_AUTH_API_BASE ||
  "https://dev-auth-keyclock-api-202915607304.us-central1.run.app";

export async function POST(req: NextRequest) {
  const payload = await req.json();

  const res = await fetch(`${AUTH_API}/auth/email/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const data = await res.json();

  if (!res.ok || data.status === "error") {
    return Response.json(
      { error: data.message, reason: data.reason },
      { status: 400 },
    );
  }

  return Response.json({ userId: data.userId });
}
