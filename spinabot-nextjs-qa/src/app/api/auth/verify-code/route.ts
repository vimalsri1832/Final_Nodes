const AUTH_API =
  process.env.NEXT_PUBLIC_AUTH_API_BASE ||
  "https://dev-auth-keyclock-api-202915607304.us-central1.run.app";

export async function POST(req: Request) {
  const { userId, code } = await req.json();

  const res = await fetch(
    `${AUTH_API}/auth/email/verify-code/${userId}/${code}`,
    { method: "POST", headers: { "Content-Type": "application/json" } },
  );

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    return Response.json(
      { error: err.message || "Invalid verification code" },
      { status: 400 },
    );
  }

  return Response.json({ success: true });
}
