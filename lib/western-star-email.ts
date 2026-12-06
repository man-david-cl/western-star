export async function sendWesternStarEmail(message: {
  to: string;
  subject: string;
  text: string;
  html: string;
}) {
  const endpoint = process.env.GOOGLE_APPS_SCRIPT_URL;
  const token = process.env.GOOGLE_APPS_SCRIPT_TOKEN;

  if (!endpoint || !token) {
    throw new Error("Gmail sender is not configured. Set GOOGLE_APPS_SCRIPT_URL and GOOGLE_APPS_SCRIPT_TOKEN in Vercel.");
  }

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...message, token }),
    redirect: "follow",
    cache: "no-store",
  });

  const raw = await response.text();
  let result: { ok?: boolean; error?: string; accepted?: boolean; to?: string };
  try {
    result = JSON.parse(raw);
  } catch {
    throw new Error("Google Apps Script returned an unexpected response. Check that the Web App deployment is active.");
  }

  if (!response.ok || !result.ok) {
    throw new Error(result.error || "Google Apps Script could not send the email.");
  }

  return result;
}
