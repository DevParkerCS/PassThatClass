import { useEffect, useState } from "react";
import styles from "./Contact.module.scss";
import { Spinner } from "../../components/Spinner/Spinner";
import axios from "axios";
import { useNavigate } from "react-router-dom";

export const Contact = () => {
  const nav = useNavigate();

  const [hp, setHp] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    setError("");
  }, [email, subject, message]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (hp || sending) return;

    if (!email) return setError("Email Missing");
    if (!subject) return setError("Subject Missing");
    if (!message) return setError("Message Missing");
    if (subject.length > 120)
      return setError("Subject too long. Max 120 chars");
    if (message.length > 4000)
      return setError("Message too long. Max 4000 chars");

    try {
      setSending(true);

      await axios.post(`${process.env.REACT_APP_BACKEND_API}/user/contact`, {
        email,
        subject,
        message,
        hp,
      });

      setSent(true);
      setEmail("");
      setSubject("");
      setMessage("");
    } catch (e) {
      setError("Error sending email");
    } finally {
      setSending(false);
    }
  };

  const resetForm = () => {
    setSent(false);
    setError("");
    setHp("");
  };

  return (
    <div className={`${styles.container} ${error ? styles.error : ""}`}>
      <div className={`${styles.errorWrapper} ${error ? styles.active : ""}`}>
        <p>{error}</p>
      </div>

      <h2 className={styles.title}>Contact Support</h2>

      <p className={styles.subtitle}>
        Need help, found a bug, or have a feature request? Send us a message and
        we’ll get back to you as soon as we can.
      </p>

      <p className={styles.note}>
        Please include any helpful details (what you were doing, what you
        expected, and what happened).
      </p>

      <div className={styles.formWrapper}>
        {sending ? (
          <Spinner size="l" txt="Sending Email" />
        ) : sent ? (
          <div className={styles.sentWrapper}>
            <div className={styles.sentBadge}>Message sent ✅</div>
            <p className={styles.sentTitle}>
              Thanks — we’ve received your message.
            </p>
            <p className={styles.sentText}>
              If you included your email, we’ll reply as soon as possible. You
              can also follow up anytime at{" "}
              <span className={styles.supportEmail}>
                support@passthatclass.com
              </span>
              .
            </p>

            <div className={styles.sentCtas}>
              <button
                className={styles.submit}
                onClick={() => nav("/dashboard")}
              >
                Back to Dashboard
              </button>
              <button className={styles.secondaryCta} onClick={resetForm}>
                Send Another Message
              </button>
            </div>
          </div>
        ) : (
          <form className={styles.form} onSubmit={handleSubmit}>
            <div className={styles.hpField} aria-hidden="true">
              <label htmlFor="company">Company</label>
              <input
                id="company"
                name="company"
                type="text"
                autoComplete="off"
                tabIndex={-1}
                value={hp}
                onChange={(e) => setHp(e.target.value)}
              />
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor="contact-email">
                Your Email<span className={styles.required}>*</span>
              </label>
              <input
                id="contact-email"
                className={styles.input}
                type="email"
                placeholder="you@example.com"
                value={email}
                required
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor="contact-subject">
                Subject<span className={styles.required}>*</span>
              </label>
              <input
                id="contact-subject"
                className={styles.input}
                type="text"
                required
                placeholder="Billing question / Bug report / Feature request"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                maxLength={120}
              />
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor="contact-message">
                Message<span className={styles.required}>*</span>
              </label>
              <textarea
                id="contact-message"
                className={styles.textarea}
                required
                placeholder="Tell us what’s going on…"
                rows={6}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                maxLength={4000}
              />
            </div>

            <div className={styles.ctas}>
              <button className={styles.submit} type="submit">
                Send Message
              </button>
            </div>

            <p className={styles.footer}>
              You can also reach us at{" "}
              <span className={styles.supportEmail}>
                support@passthatclass.com
              </span>
              .
            </p>
          </form>
        )}
      </div>
    </div>
  );
};
