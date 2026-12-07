"use client";

import { useState } from "react";
import type { FormEvent } from "react";

function toLocalDateTimeValue(date: Date) {
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 16);
}

export default function MailTestPage() {
  const [secret, setSecret] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  const minimumTime = toLocalDateTimeValue(new Date(Date.now() + 60000));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setStatus("");

    try {
      const selectedDate = new Date(scheduledAt);

      if (!scheduledAt || isNaN(selectedDate.getTime())) {
        setStatus("Please select a valid date and time.");
        return;
      }

      if (selectedDate.getTime() < Date.now() + 60000) {
        setStatus("Choose a time at least one minute in the future.");
        return;
      }

      const response = await fetch("/api/email-test", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${secret}`
        },
        body: JSON.stringify({
          scheduledAt: selectedDate.toISOString()
        })
      });

      const result = await response.json();

      if (!response.ok || !result.ok) {
        setStatus(result.error || "The email could not be scheduled.");
      } else {
        const displayTime = new Date(result.scheduledAt).toLocaleString(
          undefined,
          { dateStyle: "medium", timeStyle: "short" }
        );
        setStatus(
          `Scheduled successfully. Google Apps Script will automatically attempt to send the email to ${result.recipient} at ${displayTime}. Timing may vary slightly.`
        );
      }
    } catch {
      setStatus("Could not contact the WESTERN STAR email scheduling endpoint.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, background: "#f4f6f9", fontFamily: "Arial, sans-serif" }}>
      <section style={{ width: "100%", maxWidth: 480, padding: 28, borderRadius: 14, background: "#fff", boxShadow: "0 12px 40px rgba(20,36,58,.10)" }}>
        <p style={{ margin: 0, color: "#9a7b3d", letterSpacing: 2, fontSize: 12, fontWeight: 700 }}>WESTERN STAR</p>
        <h1 style={{ color: "#14243a", fontSize: 24, margin: "12px 0" }}>Schedule an email</h1>
        <p style={{ color: "#526174", lineHeight: 1.6 }}>
          Choose when the test email should be sent automatically. You do not need to keep this page open.
        </p>
        <p style={{ color: "#526174", fontSize: 13, lineHeight: 1.5 }}>
          From: { "westernstarmcp@gmail.com" }<br />
          To: { "celestinedavid92@gmail.com" }
        </p>
        <form onSubmit={submit}>
          <label htmlFor="scheduled-at" style={{ display: "block", marginBottom: 8, color: "#253247", fontWeight: 600 }}>Date and time (your device's local time)</label>
          <input
            id="scheduled-at"
            type="datetime-local"
            required
            min={minimumTime}
            value={scheduledAt}
            onChange={(event) => setScheduledAt(event.target.value)}
            style={{ width: "100%", boxSizing: "border-box", padding: 13, border: "1px solid #ccd3dc", borderRadius: 8, marginBottom: 14 }}
          />
          <label htmlFor="test-secret" style={{ display: "block", marginBottom: 8, color: "#253247", fontWeight: 600 }}>Website test secret</label>
          <input
            id="test-secret"
            type="password"
            autoComplete="off"
            required
            value={secret}
            onChange={(event) => setSecret(event.target.value)}
            style={{ width: "100%", boxSizing: "border-box", padding: 13, border: "1px solid #ccd3dc", borderRadius: 8, marginBottom: 14 }}
          />
          <button type="submit" disabled={busy} style={{ width: "100%", border: 0, borderRadius: 8, padding: 14, background: "#14243a", color: "#fff", fontWeight: 700, opacity: busy ? .65 : 1 }}>
            {busy ? "Scheduling..." : "Schedule automatic email"}
          </button>
        </form>
        {status && <p role="status" style={{ marginTop: 18, padding: 13, background: "#f4f6f9", borderRadius: 8, color: "#253247", lineHeight: 1.5 }}>{status}</p>}
        <p style={{ marginTop: 20, color: "#718096", fontSize: 12, lineHeight: 1.5 }}>
          One pending test email at a time. This test route only sends to the fixed recipient above. Google trigger timing may vary; Gmail may place messages in Inbox or Spam.
        </p>
      </section>
    </main>
  );
}
