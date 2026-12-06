import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const CLIENT_EMAIL = "creeper1218@yahoo.com";
const CLIENT_NAME = "Lori Pope";
const DUE_DATE = "2026-12-07";
const OUTSTANDING_BALANCE = 700;

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const authorization = request.headers.get("authorization");

  if (!cronSecret || authorization !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const todayInLagos = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Lagos",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  if (todayInLagos !== DUE_DATE) {
    return NextResponse.json({
      sent: false,
      reason: "Reminder is only scheduled for the due date.",
      dueDate: DUE_DATE,
      todayInLagos,
    });
  }

  const apiKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.RESEND_FROM_EMAIL;

  if (!apiKey || !fromEmail) {
    return NextResponse.json(
      { error: "Email service is not configured. Add RESEND_API_KEY and RESEND_FROM_EMAIL in Vercel." },
      { status: 503 }
    );
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "Idempotency-Key": `western-star-investment-reminder-${DUE_DATE}`,
    },
    body: JSON.stringify({
      from: fromEmail,
      to: [CLIENT_EMAIL],
      subject: "WESTERN STAR — Investment payment due December 7, 2026",
      text: `Dear ${CLIENT_NAME},

This is a friendly reminder that your WESTERN STAR investment settlement is due on December 7, 2026.

Outstanding investment balance: $${OUTSTANDING_BALANCE.toLocaleString("en-US")}.

Please contact your investment representative if you have already made the payment or need to confirm the balance.

Thank you,
WESTERN STAR
Merchandise Capital Portfolio`,
      html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#17243a;line-height:1.6"><div style="background:#10213a;padding:28px;color:#fff"><div style="font-size:12px;letter-spacing:3px;color:#d8c18b">WESTERN STAR</div><div style="font-size:13px;margin-top:6px">MERCHANDISE CAPITAL PORTFOLIO</div></div><div style="padding:28px;border:1px solid #e6e8ed"><p>Dear ${CLIENT_NAME},</p><p>This is a friendly reminder that your next investment settlement is due on <strong>December 7, 2026</strong>.</p><div style="background:#f6f3eb;padding:20px;margin:22px 0"><div style="font-size:11px;letter-spacing:1.5px;color:#687386">OUTSTANDING INVESTMENT BALANCE</div><div style="font-size:30px;font-weight:bold;color:#17243a;margin-top:6px">$${OUTSTANDING_BALANCE.toLocaleString("en-US")}</div></div><p>If you have already made this payment, please disregard this reminder and contact your investment representative to confirm that the payment has been recorded.</p><p>Thank you,<br><strong>WESTERN STAR</strong><br>Merchandise Capital Portfolio</p></div></div>`,
    }),
  });

  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    return NextResponse.json(
      { error: "Email provider rejected the reminder.", details: result },
      { status: 502 }
    );
  }

  return NextResponse.json({ sent: true, to: CLIENT_EMAIL, dueDate: DUE_DATE, provider: result });
}
