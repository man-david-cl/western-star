/**
 * WESTERN STAR - Automatic scheduled email system
 * Test-only recipient: celestinedavid92@gmail.com
 * Sender account: westernstarmcp@gmail.com
 *
 * Required Script Property: WESTERN_STAR_TOKEN
 * Web app deployment: Execute as Me; access Anyone.
 */

const CONFIG = Object.freeze({
  SENDER: "westernstarmcp@gmail.com",
  RECIPIENT: "celestinedavid92@gmail.com",
  SENDER_NAME: "WESTERN STAR",
  PENDING_KEY: "WESTERN_STAR_SCHEDULED_EMAIL"
});

function doPost(e) {
  const lock = LockService.getScriptLock();

  try {
    const data = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    const expectedToken = PropertiesService.getScriptProperties()
      .getProperty("WESTERN_STAR_TOKEN");

    if (!expectedToken || !safeEqual_(String(data.token || ""), expectedToken)) {
      return json_({ ok: false, error: "Unauthorized." });
    }

    if (data.action !== "schedule_email") {
      return json_({ ok: false, error: "Unsupported action." });
    }

    if (String(data.to || "").trim().toLowerCase() !== CONFIG.RECIPIENT) {
      return json_({ ok: false, error: "Recipient is not authorized." });
    }

    const sender = String(Session.getEffectiveUser().getEmail() || "").toLowerCase();
    if (sender !== CONFIG.SENDER) {
      return json_({ ok: false, error: "Deploy this web app from westernstarmcp@gmail.com." });
    }

    const scheduledAt = new Date(data.scheduledAt || "");
    if (!data.scheduledAt || isNaN(scheduledAt.getTime())) {
      return json_({ ok: false, error: "Invalid scheduled date and time." });
    }

    if (scheduledAt.getTime() < Date.now() + 60000) {
      return json_({ ok: false, error: "Choose a time at least one minute in the future." });
    }

    if (!lock.tryLock(10000)) {
      return json_({ ok: false, error: "Another scheduling request is being processed." });
    }

    try {
      const props = PropertiesService.getScriptProperties();

      if (props.getProperty(CONFIG.PENDING_KEY)) {
        return json_({ ok: false, error: "An email is already scheduled. Wait for it to finish." });
      }

      const job = {
        to: CONFIG.RECIPIENT,
        scheduledAt: scheduledAt.toISOString()
      };

      props.setProperty(CONFIG.PENDING_KEY, JSON.stringify(job));

      try {
        ScriptApp.newTrigger("sendWesternStarScheduledEmail")
          .timeBased()
          .at(scheduledAt)
          .create();
      } catch (triggerError) {
        props.deleteProperty(CONFIG.PENDING_KEY);
        throw triggerError;
      }

      return json_({
        ok: true,
        scheduled: true,
        sender: CONFIG.SENDER,
        recipient: CONFIG.RECIPIENT,
        scheduledAt: scheduledAt.toISOString(),
        message: "The email has been queued for automatic sending."
      });
    } finally {
      lock.releaseLock();
    }
  } catch (error) {
    console.error(error);
    return json_({ ok: false, error: "Could not schedule email. Check Apps Script Executions." });
  }
}

/**
 * Google time-based trigger entry point.
 */
function sendWesternStarScheduledEmail() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) {
    throw new Error("Could not acquire the email queue lock.");
  }

  try {
    const props = PropertiesService.getScriptProperties();
    const raw = props.getProperty(CONFIG.PENDING_KEY);
    if (!raw) return;

    const job = JSON.parse(raw);

    if (job.to !== CONFIG.RECIPIENT) {
      props.deleteProperty(CONFIG.PENDING_KEY);
      throw new Error("Queued recipient failed the safety check.");
    }

    const sender = String(Session.getEffectiveUser().getEmail() || "").toLowerCase();
    if (sender !== CONFIG.SENDER) {
      throw new Error("The trigger must execute as westernstarmcp@gmail.com.");
    }

    const subject = "WESTERN STAR | Website email integration test";
    const textBody =
      "Hello,\n\n" +
      "This email was automatically scheduled through the WESTERN STAR website.\n\n" +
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
            '<h2 style="color:#14243a;font-size:19px">Website email notification</h2>' +
            '<p>Hello,</p>' +
            '<p>This email was automatically scheduled through the WESTERN STAR website.</p>' +
            '<p style="padding:16px;background:#f4f6f9;border-radius:6px">This is a test notification only. No payment is being requested.</p>' +
            '<p>Thank you,<br><strong>WESTERN STAR</strong></p>' +
          '</div>' +
          '<div style="padding:14px;background:#14243a;text-align:center;color:#d9c18a;font-size:12px">Official Portfolio Notification</div>' +
        '</div>' +
      '</div>';

    MailApp.sendEmail({
      to: CONFIG.RECIPIENT,
      subject: subject,
      body: textBody,
      htmlBody: htmlBody,
      name: CONFIG.SENDER_NAME
    });

    props.deleteProperty(CONFIG.PENDING_KEY);
    console.log("Email submitted to " + CONFIG.RECIPIENT);
  } finally {
    lock.releaseLock();
    deleteEmailTriggers_();
  }
}

function deleteEmailTriggers_() {
  ScriptApp.getProjectTriggers().forEach(function(trigger) {
    if (trigger.getHandlerFunction() === "sendWesternStarScheduledEmail") {
      ScriptApp.deleteTrigger(trigger);
    }
  });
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
  return ContentService.createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}
