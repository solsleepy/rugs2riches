"use client";

import { useState, type FormEvent } from "react";
import styles from "./contact.module.css";

const topics = ["General enquiry", "Product feedback", "Website feedback", "New product idea", "Order support", "Other"] as const;
const email = "rugs2riches.uk@gmail.com";
const formId = process.env.NEXT_PUBLIC_R2R_FEEDBACK_FORM_ID;
const endpoint = formId && /^[a-zA-Z0-9]+$/.test(formId) ? `https://formspree.io/f/${formId}` : null;

export default function ContactForm() {
  const [topic, setTopic] = useState<string>(topics[0]);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [orderNumber, setOrderNumber] = useState("");
  const [replyEmail, setReplyEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState("");
  const orderReference = topic === "Order support" ? orderNumber.trim() : "";
  const body = [...(name.trim() ? [`Name: ${name.trim()}`] : []), `Topic: ${topic}`, ...(orderReference ? [`Order number: ${orderReference}`] : []), "", message.trim()].join("\n");
  const draft = `mailto:${email}?subject=${encodeURIComponent(`R2R | ${topic}`)}&body=${encodeURIComponent(body)}`;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!message.trim()) {
      setNotice("Please enter your message.");
      return;
    }
    if (endpoint) {
      setSubmitting(true);
      setNotice("");
      try {
        const response = await fetch(endpoint, {
          method: "POST",
          headers: { Accept: "application/json", "Content-Type": "application/json" },
          body: JSON.stringify({ name: name.trim(), email: replyEmail.trim(), topic, ...(orderReference ? { order_number: orderReference } : {}), message: message.trim(), subject: `R2R | ${topic}` }),
        });
        if (!response.ok) throw new Error("Unable to submit");
        const result: unknown = await response.json();
        if (typeof result !== "object" || !result || !("ok" in result) || result.ok !== true) throw new Error("Unable to confirm receipt");
        setNotice("Thank you. Your feedback has been received.");
        setMessage("");
        setName("");
        setOrderNumber("");
        setReplyEmail("");
      } catch {
        setNotice("We couldn’t confirm your submission. Your message is still here. You can copy it and email our support address instead.");
      } finally {
        setSubmitting(false);
      }
      return;
    }
    window.location.href = draft;
    setNotice("Your email draft is ready to open. Please send it from your email app; no message has been submitted on this page.");
  }

  async function copyMessage() {
    if (!message.trim()) {
      setNotice("Please enter your message.");
      return;
    }
    try {
      await navigator.clipboard.writeText(`To: ${email}\nSubject: R2R | ${topic}\n\n${body}`);
      setNotice("Message copied. Paste it into your email app and send it to our support address.");
    } catch {
      setNotice("Couldn’t copy automatically. Select and copy your message, then email our support address.");
    }
  }

  return (
    <form onSubmit={submit} className={styles.form}>
      <label>Topic<select value={topic} onChange={event => { setTopic(event.target.value); if (event.target.value !== "Order support") setOrderNumber(""); }}>
        {topics.map(item => <option key={item}>{item}</option>)}
      </select></label>
      {topic === "Order support" && <label>Order number <span>(if available)</span><input type="text" maxLength={60} value={orderNumber} onChange={event => setOrderNumber(event.target.value)} placeholder="e.g. #1001" aria-describedby="order-number-help" /><span id="order-number-help">You can find this in your order confirmation email.</span></label>}
      <label>Name <span>(optional)</span><input autoComplete="name" maxLength={80} value={name} onChange={event => setName(event.target.value)} placeholder="Your name" /></label>
      {endpoint && <label>Email <span>(required for replies)</span><input type="email" required autoComplete="email" maxLength={254} value={replyEmail} onChange={event => setReplyEmail(event.target.value)} placeholder="you@example.com" /></label>}
      <label>Message <span>(required)</span><textarea required minLength={1} maxLength={1500} rows={7} value={message} onChange={event => setMessage(event.target.value)} placeholder="Tell us what’s on your mind…" /></label>
      <div className={styles.meta}><span>Do not include passwords or payment details.</span><span>{message.length}/1500</span></div>
      <p className={styles.help}>{endpoint ? "Your feedback and email address will be sent to Rugs2Riches through Formspree so we can respond." : "This opens a prefilled message in your email app. You can review it before sending."}</p>
      <div className={styles.actions}>
        <button type="submit" disabled={submitting} className={styles.primary}>{submitting ? "Sending…" : endpoint ? "Send message" : "Open email draft"} <span aria-hidden="true">↗</span></button>
        <button type="button" onClick={copyMessage} className={styles.secondary}>Copy message</button>
      </div>
      <p role="status" aria-live="polite" className={styles.notice}>{notice}</p>
    </form>
  );
}
