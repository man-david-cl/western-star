import { NextResponse } from "next/server";
import { sendWesternStarEmail } from "@/lib/western-star-email";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const TEST_RECIPIENT = "davidcelestine121@gmail.com";
const TARGET_LAGOS_MINUTE = "2026-12-06 20:26";
async function sendTestEmail() {
  const result = await sendWesternStarEmail({
    to: TEST_RECIPIENT,
    subject: "WESTERN STAR — Gmail delivery test",
    text: "This is a test email from the WESTERN STAR investment dashboard. Gmail sending is connected if you received this message. This is only a test; no client payment reminder has been sent.",
    html: '<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#17243a;line-height:1.6"><div style="background:#10213a;padding:24px;color:#fff"><strong style="letter-spacing:3px;color:#d8c18b">WESTERN STAR</strong><div>Gmail delivery test</div></div><div style="padding:24px;border:1px solid #e6e8ed"><h2>Test email</h2><p>This is a test from the WESTERN STAR investment dashboard.</p><p>If you received this message, Gmail sending is connected.</p><p><strong>No client payment reminder has been sent.</strong></p></div></div>',
  });
  return NextResponse.json({ sent: true, to: TEST_RECIPIENT, provider: "Gmail via Google Apps Script", result });
}
function authorized(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  return !!cronSecret && request.headers.get("authorization") === "Bearer " + cronSecret;
}
// Vercel production cron invokes this at 20:26 Africa/Lagos on Dec 6, 2026.
export async function GET(request: Request) {
  if (!authorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const now = new Date();
  const currentMinute = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Lagos", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).format(now).replace(",", "").replace("T", " ");
  if (currentMinute !== TARGET_LAGOS_MINUTE) {
    return NextResponse.json({ sent: false, reason: "Outside the one-time test window.", currentMinute });
  }
  try { return await sendTestEmail(); }
  catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Test email failed." }, { status: 503 }); }
}
// Manual fallback remains restricted to the user's test address.
export async function POST(request: Request) {
  if (!authorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try { return await sendTestEmail(); }
  catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Test email failed." }, { status: 503 }); }
}
