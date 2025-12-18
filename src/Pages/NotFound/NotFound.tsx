import { useNavigate } from "react-router-dom";
import styles from "./NotFound.module.scss";

export const NotFoundPage = () => {
  const nav = useNavigate();

  return (
    <main className={styles.page}>
      <section className={styles.card} aria-labelledby="notfound-title">
        <div className={styles.topRow}>
          <div className={styles.badge}>404</div>

          <div className={styles.iconWrap} aria-hidden="true">
            {/* simple inline icon so you don't need extra deps */}
            <svg
              className={styles.icon}
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M12 2.75c5.11 0 9.25 4.14 9.25 9.25S17.11 21.25 12 21.25 2.75 17.11 2.75 12 6.89 2.75 12 2.75Z"
                stroke="currentColor"
                strokeWidth="1.6"
                opacity="0.9"
              />
              <path
                d="M9.4 9.6l5.2 5.2M14.6 9.6l-5.2 5.2"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>

        <h1 id="notfound-title" className={styles.title}>
          Page not found
        </h1>

        <p className={styles.subtitle}>
          The link you followed may be broken, or the page may have moved. If
          you think this is a mistake, let us know.
        </p>

        <div className={styles.actions}>
          <button className={styles.primaryBtn} onClick={() => nav("/")}>
            Go home
          </button>

          <button
            className={styles.secondaryBtn}
            onClick={() => nav("/contact")}
          >
            Contact
          </button>

          <button className={styles.ghostBtn} onClick={() => nav(-1)}>
            Go back
          </button>
        </div>

        <div className={styles.meta}>
          <span className={styles.metaLabel}>Tip:</span> Check the URL for typos
          or head back to the dashboard.
        </div>
      </section>
    </main>
  );
};
