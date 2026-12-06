import { NextResponse } from "next/server";
import { sendWesternStarEmail } from "@/lib/western-star-email";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const TEST_RECIPIENT = "celestinedavid92@gmail.com";

async function sendTestEmail() {
  const result = await sendWesternStarEmail({
    to: TEST_RECIPIENT,
    subject: "WESTERN STAR — Gmail delivery test",
    text: "This is a test email from the WESTERN STAR investment dashboard. Gmail sending is connected if you received this message. This is only a test; no client payment reminder has been sent.",
    html: '<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#17243a;line-height:1.6"><div style="background:#10213a;padding:24px;color:#fff"><strong style="letter-spacing:3px;color:#d8c18b">WESTERN STAR</strong><div>Gmail delivery test</div></div><div style="padding:24px;border:1px solid #e6e8ed"><h2>Test email</h2><p>This is a test from the WESTERN STAR investment dashboard.</p><p>If you received this message, Gmail sending is connected.</p><p><strong>No client payment reminder has been sent.</strong></p></div></div>',
  });
  console.log("WESTERN_STAR_TEST_SEND_RESULT", JSON.stringify(result));
  return NextResponse.json({ sent: true, to: TEST_RECIPIENT, provider: "Gmail via Google Apps Script", result });
}

function authorizedCron(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  return !!cronSecret && request.headers.get("authorization") === "Bearer " + cronSecret;
}

function authorizedManualTest(request: Request) {
  const token = process.env.WESTERN_STAR_TEST_TRIGGER_TOKEN;
  const supplied = new URL(request.url).searchParams.get("key");
  return !!token && !!supplied && supplied === token;
}

export async function GET(request: Request) {
  if (!authorizedCron(request) && !authorizedManualTest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    return await sendTestEmail();
  } catch (error) {
    const message = error instanceof Error ? error.message : "Test email failed.";
    console.error("WESTERN_STAR_TEST_SEND_FAILED", message);
    return NextResponse.json({ sent: false, error: message }, { status: 503 });
  }
}

export async function POST(request: Request) {
  if (!authorizedCron(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    return await sendTestEmail();
  } catch (error) {
    const message = error instanceof Error ? error.message : "Test email failed.";
    console.error("WESTERN_STAR_TEST_SEND_FAILED", message);
    return NextResponse.json({ sent: false, error: message }, { status: 503 });
  }
}
