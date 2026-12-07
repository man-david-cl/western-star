"use client";

import { useState } from "react";
import type { FormEvent } from "react";

export default function MailTestPage() {
  const [secret, setSecret] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setStatus("");

    try {
      const response = await fetch("/api/email-test", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${secret}`
        },
        body: JSON.stringify({})
      });

      const result = await response.json();
      if (!response.ok || !result.ok) {
        setStatus(result.error || "The email could not be scheduled.");
      } else {
        const localTime = result.scheduledAt
          ? new Date(result.scheduledAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })
          : "approximately two minutes from now";
        setStatus(`Scheduled successfully. Google Apps Script will attempt to send the test email to celestinedavid92@gmail.com at approximately ${localTime}. Check Inbox and Spam. Trigger timing can vary slightly.`);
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
        <h1 style={{ color: "#14243a", fontSize: 24, margin: "12px 0" }}>Email scheduling test</h1>
        <p style={{ color: "#526174", lineHeight: 1.6 }}>This protected website test queues one email from westernstarmcp@gmail.com to celestinedavid92@gmail.com for approximately two minutes after you press the button. It cannot send to Lari.</p>
        <form onSubmit={submit}>
          <label htmlFor="test-secret" style={{ display: "block", marginBottom: 8, color: "#253247", fontWeight: 600 }}>Website test secret</label>
          <input id="test-secret" type="password" autoComplete="off" required value={secret} onChange={(event) => setSecret(event.target.value)} style={{ width: "100%", boxSizing: "border-box", padding: 13, border: "1px solid #ccd3dc", borderRadius: 8, marginBottom: 14 }} />
          <button type="submit" disabled={busy} style={{ width: "100%", border: 0, borderRadius: 8, padding: 14, background: "#14243a", color: "#fff", fontWeight: 700, opacity: busy ? .65 : 1 }}>
            {busy ? "Scheduling email..." : "Schedule test email (2 minutes)"}
          </button>
        </form>
        {status && <p role="status" style={{ marginTop: 18, padding: 13, background: "#f4f6f9", borderRadius: 8, color: "#253247", lineHeight: 1.5 }}>{status}</p>}
        <p style={{ marginTop: 20, color: "#718096", fontSize: 12, lineHeight: 1.5 }}>Test-only route. No recurring schedule is configured. Google trigger timing may vary slightly. Never share the website test secret.</p>
      </section>
    </main>
  );
}
