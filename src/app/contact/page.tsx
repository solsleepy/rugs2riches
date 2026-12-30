import type { Metadata } from "next";
import ContactForm from "./ContactForm";
import styles from "./contact.module.css";

export const metadata: Metadata = {
  title: "Contact | Rugs2Riches",
  description: "Get in touch with Rugs2Riches for customer support, product feedback and new ideas.",
};

export default function ContactPage() {
  return (
    <main className={styles.shell}>
      <header className={styles.intro}>
        <div className="eyebrow"><span className="eyebrow-rule" /> R2R / SUPPORT DESK</div>
        <h1>CONTACT<span>.</span></h1>
        <p>Questions, feedback or your next big idea? We want to hear from you.</p>
      </header>
      <div className={styles.grid}>
        <aside className={styles.sidebar}>
          <div className={styles.panel}>
            <span className={styles.kicker}>01 / GET IN TOUCH</span>
            <h2>Let’s talk.</h2>
            <p>Tell us what’s working, what we could improve, or what you’d like to see in the next drop.</p>
            <span className={styles.kicker}>EMAIL SUPPORT</span>
            <a className={styles.email} href="mailto:rugs2riches.uk@gmail.com">rugs2riches.uk@gmail.com</a>
          </div>
          <div className={styles.panel}>
            <span className={styles.kicker}>02 / FIND US</span>
            <p>Follow the latest collections and updates on X.</p>
            <a className={styles.social} href="https://x.com/getRugs2Riches" target="_blank" rel="noopener noreferrer">@getRugs2Riches <span aria-hidden="true">↗</span></a>
          </div>
        </aside>
        <section className={styles.panel} aria-labelledby="feedback-heading">
          <span className={styles.kicker}>03 / SEND FEEDBACK</span>
          <h2 id="feedback-heading">Your message</h2>
          <ContactForm />
        </section>
      </div>
    </main>
  );
}
