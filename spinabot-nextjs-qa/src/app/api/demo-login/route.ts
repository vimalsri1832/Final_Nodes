// src/app/api/demo-login/route.ts
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export async function GET(req: NextRequest) {
  if (process.env.DEMO_MODE !== "true") {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  const email = process.env.DEMO_EMAIL!;
  const password = process.env.DEMO_PASSWORD!;
  const callback = process.env.DEMO_REDIRECT || "/";

  // Better Auth login – returns a Response with JSON body
  const res = await auth.api.signInEmail({
    body: {
      email,
      password,
      callbackURL: callback, // e.g. "/workflows"
    },
    headers: await headers(),
    asResponse: true,
  });

  // Try to read the JSON body: { redirect: boolean, url: string, ... }
  let data: any = null;
  try {
    data = await res.clone().json();
  } catch {
    // If body is not JSON, just return the original response
  }

  if (data?.redirect && data?.url) {
    // Determine the correct base URL for both local and Cloud Run deployments
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 
                    process.env.APP_URL || 
                    new URL(req.url).origin;
    
    // Make absolute URL if Better Auth gives a relative one
    const redirectUrl = data.url.startsWith("http")
      ? data.url
      : new URL(data.url, baseUrl).toString();

    // Create a real redirect response
    const nextRes = NextResponse.redirect(redirectUrl);

    // Forward Set-Cookie so the session is stored
    const setCookie = res.headers.get("set-cookie");
    if (setCookie) {
      nextRes.headers.set("set-cookie", setCookie);
    }

    return nextRes;
  }

  // Fallback: if no redirect info, just return Better Auth's response
  return res;
}
