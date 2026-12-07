/**
 * WESTERN STAR - Google Apps Script mail gateway
 *
 * Deploy as Web App:
 *   Execute as: Me (westernstarmcp@gmail.com)
 *   Who has access: Anyone
 *
 * Before deployment:
 *   Project Settings > Script Properties
 *   Add WESTERN_STAR_TOKEN with a long random secret.
 *
 * This version is TEST-ONLY. It can send only to
 * celestinedavid92@gmail.com. It does not send to Lari.
 */

const CONFIG = Object.freeze({
  SENDER_ACCOUNT: "westernstarmcp@gmail.com",
  TEST_RECIPIENT: "celestinedavid92@gmail.com",
  SENDER_NAME: "WESTERN STAR"
});

function doPost(e) {
  let lock;

  try {
    const payload = JSON.parse(
      (e && e.postData && e.postData.contents) || "{}"
    );

    const expectedToken = PropertiesService
      .getScriptProperties()
      .getProperty("WESTERN_STAR_TOKEN");

    if (!expectedToken || !safeEqual_(String(payload.token || ""), expectedToken)) {
      return json_({ ok: false, error: "Unauthorized" });
    }

    if (payload.action !== "test_email") {
      return json_({ ok: false, error: "Unsupported action" });
    }

    const recipient = String(payload.to || "").trim().toLowerCase();
    if (recipient !== CONFIG.TEST_RECIPIENT) {
      return json_({ ok: false, error: "This deployment is restricted to the test recipient." });
    }

    const sender = String(Session.getEffectiveUser().getEmail() || "").toLowerCase();
    if (sender !== CONFIG.SENDER_ACCOUNT) {
      return json_({ ok: false, error: "Deploy this web app from the authorized WESTERN STAR Gmail account." });
    }

    const subject = "WESTERN STAR | Website email integration test";
    const textBody =
      "Hello,\n\n" +
      "This is a test email sent through the WESTERN STAR website integration.\n\n" +
      "This is a test notification only. No payment is being requested.\n\n" +
      "WESTERN STAR\nMerchandise Capital Portfolio";

    const htmlBody =
      '<div style="margin:0;padding:28px 12px;background:#f4f6f9;font-family:Arial,sans-serif;color:#253247">' +
        '<div style="max-width:560px;margin:auto;background:#fff;border-radius:10px;overflow:hidden">' +
          '<div style="background:#14243a;padding:26px;text-align:center">' +
            '<h1 style="margin:0;color:#fff;letter-spacing:3px;font-size:23px">WESTERN STAR</h1>' +
            '<p style="margin:9px 0 0;color:#d9c18a">Merchandise Capital Portfolio</p>' +
          '</div>' +
          '<div style="padding:30px">' +
            '<h2 style="color:#14243a;font-size:19px">Website email integration test</h2>' +
            '<p>Hello,</p>' +
            '<p>This test message was sent through the WESTERN STAR website integration.</p>' +
            '<p style="padding:16px;background:#f4f6f9;border-radius:6px">This is a test notification only. No payment is being requested.</p>' +
            '<p>Thank you,<br><strong>WESTERN STAR</strong></p>' +
          '</div>' +
          '<div style="padding:14px;background:#14243a;text-align:center;color:#d9c18a;font-size:12px">Official Portfolio Notification</div>' +
        '</div>' +
      '</div>';

    lock = LockService.getScriptLock();
    if (!lock.tryLock(10000)) {
      return json_({ ok: false, error: "Another email request is being processed. Try again shortly." });
    }

    const cache = CacheService.getScriptCache();
    if (cache.get("WESTERN_STAR_TEST_SENT")) {
      return json_({ ok: false, error: "A test email was sent recently. Wait 60 seconds before testing again." });
    }

    MailApp.sendEmail({
      to: CONFIG.TEST_RECIPIENT,
      subject: subject,
      body: textBody,
      htmlBody: htmlBody,
      name: CONFIG.SENDER_NAME
    });

    cache.put("WESTERN_STAR_TEST_SENT", "1", 60);

    return json_({
      ok: true,
      accepted: true,
      to: CONFIG.TEST_RECIPIENT,
      sender: CONFIG.SENDER_ACCOUNT
    });

  } catch (error) {
    console.error(error);
    return json_({ ok: false, error: "Email gateway failed. Check Apps Script Executions for details." });
  } finally {
    if (lock && lock.hasLock()) lock.releaseLock();
  }
}

function testWesternStarEmail() {
  const sender = String(Session.getEffectiveUser().getEmail() || "").toLowerCase();

  if (sender !== CONFIG.SENDER_ACCOUNT) {
    throw new Error("Run this test while signed into " + CONFIG.SENDER_ACCOUNT);
  }

  MailApp.sendEmail({
    to: CONFIG.TEST_RECIPIENT,
    subject: "WESTERN STAR | Direct Gmail test",
    body: "This is a direct Gmail test from the WESTERN STAR mailing system. No payment is being requested.",
    name: CONFIG.SENDER_NAME
  });

  console.log("Test email submitted to " + CONFIG.TEST_RECIPIENT);
}

function safeEqual_(a, b) {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) {
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return mismatch === 0;
}

function json_(value) {
  return ContentService
    .createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}
