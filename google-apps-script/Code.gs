/**
 * WESTERN STAR - Google Apps Script delayed mail gateway
 * TEST ONLY: sends exclusively to celestinedavid92@gmail.com.
 *
 * Deploy as Web App:
 * Execute as: Me (westernstarmcp@gmail.com)
 * Who has access: Anyone
 * Script Property: WESTERN_STAR_TOKEN
 */

const CONFIG = Object.freeze({
  SENDER_ACCOUNT: "westernstarmcp@gmail.com",
  TEST_RECIPIENT: "celestinedavid92@gmail.com",
  SENDER_NAME: "WESTERN STAR",
  PENDING_KEY: "WESTERN_STAR_PENDING_TEST_EMAIL"
});

function doPost(e) {
  try {
    const payload = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    const expectedToken = PropertiesService.getScriptProperties().getProperty("WESTERN_STAR_TOKEN");

    if (!expectedToken || !safeEqual_(String(payload.token || ""), expectedToken)) {
      return json_({ ok: false, error: "Unauthorized" });
    }

    if (payload.action !== "schedule_test_email") {
      return json_({ ok: false, error: "Unsupported action" });
    }

    if (String(payload.to || "").trim().toLowerCase() !== CONFIG.TEST_RECIPIENT) {
      return json_({ ok: false, error: "This deployment is restricted to the test recipient." });
    }

    const sender = String(Session.getEffectiveUser().getEmail() || "").toLowerCase();
    if (sender !== CONFIG.SENDER_ACCOUNT) {
      return json_({ ok: false, error: "Deploy this web app from westernstarmcp@gmail.com." });
    }

    const delayMs = Number(payload.delayMs);
    if (delayMs !== 120000) {
      return json_({ ok: false, error: "Only the approved 2-minute test delay is supported." });
    }

    const lock = LockService.getScriptLock();
    if (!lock.tryLock(10000)) {
      return json_({ ok: false, error: "Another email request is being processed. Try again shortly." });
    }

    try {
      const props = PropertiesService.getScriptProperties();
      if (props.getProperty(CONFIG.PENDING_KEY)) {
        return json_({ ok: false, error: "A delayed test email is already queued. Wait for it to finish before scheduling another." });
      }

      const scheduledAt = new Date(Date.now() + delayMs);
      props.setProperty(CONFIG.PENDING_KEY, JSON.stringify({
        to: CONFIG.TEST_RECIPIENT,
        scheduledAt: scheduledAt.toISOString()
      }));

      try {
        ScriptApp.newTrigger("sendScheduledWesternStarTestEmail")
          .timeBased()
          .after(delayMs)
          .create();
      } catch (triggerError) {
        props.deleteProperty(CONFIG.PENDING_KEY);
        throw triggerError;
      }

      return json_({
        ok: true,
        scheduled: true,
        to: CONFIG.TEST_RECIPIENT,
        sender: CONFIG.SENDER_ACCOUNT,
        scheduledAt: scheduledAt.toISOString(),
        message: "The test email has been queued. Google Apps Script will process it after approximately two minutes."
      });
    } finally {
      lock.releaseLock();
    }
  } catch (error) {
    console.error(error);
    return json_({ ok: false, error: "Could not schedule the email. Check Apps Script Executions for details." });
  }
}

/**
 * Trigger handler. Only sends the single queued test email to the fixed recipient.
 */
function sendScheduledWesternStarTestEmail() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) throw new Error("Could not acquire mail queue lock.");

  try {
    const props = PropertiesService.getScriptProperties();
    const raw = props.getProperty(CONFIG.PENDING_KEY);
    if (!raw) return;

    const job = JSON.parse(raw);
    if (job.to !== CONFIG.TEST_RECIPIENT) {
      props.deleteProperty(CONFIG.PENDING_KEY);
      throw new Error("Queued recipient failed the safety check.");
    }

    const sender = String(Session.getEffectiveUser().getEmail() || "").toLowerCase();
    if (sender !== CONFIG.SENDER_ACCOUNT) {
      props.deleteProperty(CONFIG.PENDING_KEY);
      throw new Error("The trigger must execute as westernstarmcp@gmail.com.");
    }

    const subject = "WESTERN STAR | Website email integration test";
    const textBody =
      "Hello,\n\n" +
      "This is a test email scheduled through the WESTERN STAR website.\n\n" +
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
            '<p>This test message was scheduled and sent through the WESTERN STAR website.</p>' +
            '<p style="padding:16px;background:#f4f6f9;border-radius:6px">This is a test notification only. No payment is being requested.</p>' +
            '<p>Thank you,<br><strong>WESTERN STAR</strong></p>' +
          '</div>' +
          '<div style="padding:14px;background:#14243a;text-align:center;color:#d9c18a;font-size:12px">Official Portfolio Notification</div>' +
        '</div>' +
      '</div>';

    MailApp.sendEmail({
      to: CONFIG.TEST_RECIPIENT,
      subject: subject,
      body: textBody,
      htmlBody: htmlBody,
      name: CONFIG.SENDER_NAME
    });

    props.deleteProperty(CONFIG.PENDING_KEY);
    console.log("Scheduled WESTERN STAR test email submitted to " + CONFIG.TEST_RECIPIENT);
  } finally {
    lock.releaseLock();
    deleteScheduledTriggers_();
  }
}

function deleteScheduledTriggers_() {
  ScriptApp.getProjectTriggers().forEach(function(trigger) {
    if (trigger.getHandlerFunction() === "sendScheduledWesternStarTestEmail") {
      ScriptApp.deleteTrigger(trigger);
    }
  });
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
  for (let i = 0; i < a.length; i++) mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return mismatch === 0;
}

function json_(value) {
  return ContentService.createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}
