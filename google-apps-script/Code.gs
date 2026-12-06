/**
 * WESTERN STAR Gmail sender
 * Deploy as a Web App: Execute as Me; access Anyone.
 * Store WESTERN_STAR_TOKEN in Project Settings > Script Properties.
 */
function doPost(e) {
  try {
    const payload = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    const expected = PropertiesService.getScriptProperties().getProperty("WESTERN_STAR_TOKEN");
    if (!expected || payload.token !== expected) {
      return json({ ok: false, error: "Unauthorized" });
    }

    const to = String(payload.to || "").trim();
    const subject = String(payload.subject || "").trim();
    const textBody = String(payload.text || "").trim();
    const htmlBody = String(payload.html || "").trim();

    if (!to || !subject || (!textBody && !htmlBody)) {
      return json({ ok: false, error: "Missing recipient, subject, or message body." });
    }

    MailApp.sendEmail({
      to: to,
      subject: subject,
      body: textBody || "Please view this email in an HTML-compatible email client.",
      htmlBody: htmlBody || undefined,
      name: "WESTERN STAR"
    });

    return json({ ok: true, accepted: true, to: to });
  } catch (err) {
    return json({ ok: false, error: String(err) });
  }
}

function json(value) {
  return ContentService
    .createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}
