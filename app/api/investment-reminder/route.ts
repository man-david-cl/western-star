import { NextResponse } from "next/server";
import { sendWesternStarEmail } from "@/lib/western-star-email";
export const dynamic = "force-dynamic";
const CLIENT_EMAIL = "creeper1218@yahoo.com";
const CLIENT_NAME = "Lori Pope";
const DUE_DATE = "2026-12-07";
const OUTSTANDING_BALANCE = 700;
export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret || request.headers.get("authorization") !== "Bearer " + cronSecret) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const todayInLagos = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  if (todayInLagos !== DUE_DATE) return NextResponse.json({ sent: false, reason: "Reminder is only scheduled for the due date.", dueDate: DUE_DATE, todayInLagos });
  try {
    const result = await sendWesternStarEmail({
      to: CLIENT_EMAIL,
      subject: "WESTERN STAR — Investment payment due December 7, 2026",
      text: "Dear " + CLIENT_NAME + ",\n\nThis is a friendly reminder that your WESTERN STAR investment settlement is due on December 7, 2026.\n\nOutstanding investment balance: $" + OUTSTANDING_BALANCE.toLocaleString("en-US") + ".\n\nIf you have already made the payment, please contact your investment representative to confirm that it has been recorded.\n\nThank you,\nWESTERN STAR\nMerchandise Capital Portfolio",
      html: '<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#17243a;line-height:1.6"><div style="background:#10213a;padding:28px;color:#fff"><div style="font-size:12px;letter-spacing:3px;color:#d8c18b">WESTERN STAR</div><div style="font-size:13px;margin-top:6px">MERCHANDISE CAPITAL PORTFOLIO</div></div><div style="padding:28px;border:1px solid #e6e8ed"><p>Dear ' + CLIENT_NAME + ',</p><p>Your next investment settlement is due on <strong>December 7, 2026</strong>.</p><div style="background:#f6f3eb;padding:20px;margin:22px 0"><div style="font-size:11px;letter-spacing:1.5px;color:#687386">OUTSTANDING INVESTMENT BALANCE</div><div style="font-size:30px;font-weight:bold;color:#17243a;margin-top:6px">$' + OUTSTANDING_BALANCE.toLocaleString("en-US") + '</div></div><p>If you have already made this payment, please disregard this reminder and contact your investment representative to confirm that the payment has been recorded.</p><p>Thank you,<br><strong>WESTERN STAR</strong><br>Merchandise Capital Portfolio</p></div></div>',
    });
    return NextResponse.json({ sent: true, to: CLIENT_EMAIL, dueDate: DUE_DATE, provider: "Gmail via Google Apps Script", result });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Email sending failed." }, { status: 503 }); }
}