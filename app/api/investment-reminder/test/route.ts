import { NextResponse } from "next/server";
import { sendWesternStarEmail } from "@/lib/western-star-email";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const TEST_RECIPIENT = "celestinedavid92@gmail.com";

async function sendTestEmail() {
  const result = await sendWesternStarEmail({
    to: TEST_RECIPIENT,
    subject: "WESTERN STAR — Investment reminder: December 7, 2026",
    text: "Hello David,\n\nThis is your WESTERN STAR investment reminder. Your scheduled investment reminder date is December 7, 2026.\n\nOutstanding investment balance: $700.\n\nIf you have already made this payment, please disregard this reminder and contact your investment representative to confirm that the payment has been recorded.\n\nThank you,\nWESTERN STAR\nMerchandise Capital Portfolio",
    html: '<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#17243a;line-height:1.6"><div style="background:#10213a;padding:28px;color:#fff"><div style="font-size:12px;letter-spacing:3px;color:#d8c18b">WESTERN STAR</div><div style="font-size:13px;margin-top:6px">MERCHANDISE CAPITAL PORTFOLIO</div></div><div style="padding:28px;border:1px solid #e6e8ed"><p>Dear David,</p><p>This is your WESTERN STAR investment reminder. Your scheduled investment reminder date is <strong>December 7, 2026</strong>.</p><div style="background:#f6f3eb;padding:20px;margin:22px 0"><div style="font-size:11px;letter-spacing:1.5px;color:#687386">OUTSTANDING INVESTMENT BALANCE</div><div style="font-size:30px;font-weight:bold;color:#17243a;margin-top:6px">$700</div></div><p>If you have already made this payment, please disregard this reminder and contact your investment representative to confirm that the payment has been recorded.</p><p>Thank you,<br><strong>WESTERN STAR</strong><br>Merchandise Capital Portfolio</p></div></div>',
  });
  console.log("WESTERN_STAR_ACTUAL_REMINDER_TEST_RESULT", JSON.stringify(result));
  return NextResponse.json({ sent: true, to: TEST_RECIPIENT, reminderDate: "2026-12-07", outstandingBalance: 700, provider: "Gmail via Google Apps Script", result });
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
