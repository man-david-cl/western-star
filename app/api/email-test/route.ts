import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TEST_RECIPIENT = "celestinedavid92@gmail.com";
const SENDER_ACCOUNT = "westernstarmcp@gmail.com";

function isValidAppsScriptUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" &&
      url.hostname === "script.google.com" &&
      /^\/macros\/s\/[^/]+\/exec$/.test(url.pathname);
  } catch {
    return false;
  }
}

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

  if (
    suppliedBuffer.length !== expectedBuffer.length ||
    !timingSafeEqual(suppliedBuffer, expectedBuffer)
  ) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized." },
      { status: 401 }
    );
  }

  if (!isValidAppsScriptUrl(appsScriptUrl)) {
    return NextResponse.json(
      { ok: false, error: "The Google Apps Script Web App URL is invalid." },
      { status: 500 }
    );
  }

  let body: { scheduledAt?: string };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request body." },
      { status: 400 }
    );
  }

  const scheduledAt = new Date(body.scheduledAt || "");

  if (
    !body.scheduledAt ||
    isNaN(scheduledAt.getTime()) ||
    scheduledAt.getTime() < Date.now() + 60000
  ) {
    return NextResponse.json(
      { ok: false, error: "Choose a date and time at least one minute in the future." },
      { status: 400 }
    );
  }

  try {
    const response = await fetch(appsScriptUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({
        action: "schedule_email",
        token: appsScriptToken,
        to: TEST_RECIPIENT,
        scheduledAt: scheduledAt.toISOString()
      }),
      cache: "no-store",
      redirect: "follow",
      signal: AbortSignal.timeout(20000)
    });

    const responseText = await response.text();
    let result: {
      ok?: boolean;
      scheduled?: boolean;
      scheduledAt?: string;
      error?: string;
      message?: string;
    };

    try {
      result = JSON.parse(responseText);
    } catch {
      return NextResponse.json(
        { ok: false, error: "Google Apps Script returned an unexpected response." },
        { status: 502 }
      );
    }

    if (!response.ok || !result.ok || !result.scheduled) {
      return NextResponse.json(
        { ok: false, error: result.error || "Google Apps Script did not schedule the email." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      scheduled: true,
      sender: SENDER_ACCOUNT,
      recipient: TEST_RECIPIENT,
      scheduledAt: result.scheduledAt,
      message: result.message || "The email has been scheduled."
    });
  } catch (error) {
    console.error("WESTERN STAR email integration error:", error);
    return NextResponse.json(
      { ok: false, error: "Could not reach Google Apps Script." },
      { status: 502 }
    );
  }
}
