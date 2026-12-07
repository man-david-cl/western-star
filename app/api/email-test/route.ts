import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TEST_RECIPIENT = "celestinedavid92@gmail.com";
const SENDER_ACCOUNT = "westernstarmcp@gmail.com";

function isValidAppsScriptUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      url.hostname === "script.google.com" &&
      /^\/macros\/s\/[^/]+\/exec$/.test(url.pathname)
    );
  } catch {
    return false;
  }
}

/**
 * Test-only integration endpoint.
 * Protected by WESTERN_STAR_TEST_SECRET.
 * It can send only to celestinedavid92@gmail.com.
 */
export async function POST(request: NextRequest) {
  const callerSecret = process.env.WESTERN_STAR_TEST_SECRET;
  const appsScriptUrl = process.env.GOOGLE_APPS_SCRIPT_URL;
  const appsScriptToken = process.env.GOOGLE_APPS_SCRIPT_TOKEN;

  if (!callerSecret || !appsScriptUrl || !appsScriptToken) {
    return NextResponse.json(
      { ok: false, error: "Email integration is not fully configured." },
      { status: 503 }
    );
  }

  const authorization = request.headers.get("authorization") || "";
  const suppliedSecret = authorization.startsWith("Bearer ")
    ? authorization.slice(7)
    : "";

  const suppliedBuffer = Buffer.from(suppliedSecret);
  const expectedBuffer = Buffer.from(callerSecret);
  if (suppliedBuffer.length !== expectedBuffer.length || !timingSafeEqual(suppliedBuffer, expectedBuffer)) {
    return NextResponse.json({ ok: false, error: "Unauthorized." }, { status: 401 });
  }

  if (!isValidAppsScriptUrl(appsScriptUrl)) {
    return NextResponse.json(
      { ok: false, error: "The Google Apps Script Web App URL is invalid." },
      { status: 500 }
    );
  }

  try {
    const response = await fetch(appsScriptUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({
        action: "test_email",
        token: appsScriptToken,
        to: TEST_RECIPIENT
      }),
      cache: "no-store",
      redirect: "follow",
      signal: AbortSignal.timeout(20000)
    });

    const responseText = await response.text();
    let result: { ok?: boolean; accepted?: boolean; error?: string };

    try {
      result = JSON.parse(responseText);
    } catch {
      console.error("Apps Script returned a non-JSON response:", response.status);
      return NextResponse.json(
        { ok: false, error: "Google Apps Script returned an unexpected response. Check its Web App deployment and access settings." },
        { status: 502 }
      );
    }

    if (!response.ok || !result.ok || !result.accepted) {
      return NextResponse.json(
        { ok: false, error: result.error || "Google Apps Script did not accept the test email." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      accepted: true,
      sender: SENDER_ACCOUNT,
      recipient: TEST_RECIPIENT,
      message: "Google Apps Script accepted the website integration test. Check the recipient's Inbox and Spam folders."
    });
  } catch (error) {
    console.error("WESTERN STAR email integration error:", error);
    return NextResponse.json(
      { ok: false, error: "Could not reach Google Apps Script. Check the Web App URL and deployment." },
      { status: 502 }
    );
  }
}
