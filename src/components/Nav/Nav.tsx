import { useNavigate } from "react-router-dom";
import styles from "./Nav.module.scss";
import { useAuthContext } from "../../context/AuthContext/AuthContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBars, faX } from "@fortawesome/free-solid-svg-icons";
import { useEffect, useMemo, useState } from "react";
import logo from "../../assets/logo.png";
import { useErrorContext } from "../../context/ErrorContext/ErrorContext";

export const Nav = () => {
  const auth = useAuthContext();
  const nav = useNavigate();
  const errorCtx = useErrorContext();

  const isAuthed = auth.authMode === "authed";
  const [menuOpen, setMenuOpen] = useState(false);

  const links = useMemo(() => {
    const items: Array<{ label: string; to: string; show?: boolean }> = [
      { label: "Home", to: "/" },
      { label: "Contact", to: "/contact" },
      isAuthed
        ? { label: "Dashboard", to: "/dashboard" }
        : { label: "Log in", to: "/login" },
      { label: "Account", to: "/account", show: isAuthed },
    ];
    return items.filter((x) => x.show !== false);
  }, [isAuthed]);

  const handleNav = (to: string) => {
    setMenuOpen(false);
    nav(to);
  };

  // close menu on resize up to desktop
  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth > 578) setMenuOpen(false);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // close menu on ESC
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className={styles.topContent}>
      <nav className={styles.navWrapper}>
        <button
          type="button"
          className={styles.brand}
          onClick={() => (isAuthed ? handleNav("/dashboard") : handleNav("/"))}
          aria-label="Go to home"
        >
          <img className={styles.navImg} src={logo} alt="PassThatClass logo" />
          <span className={styles.navTitle}>PassThatClass</span>
        </button>

        {/* Desktop links */}
        <div className={styles.navItems} aria-label="Primary navigation">
          {links.map((l) => (
            <button
              key={l.to}
              type="button"
              className={styles.navItem}
              onClick={() => handleNav(l.to)}
            >
              {l.label}
            </button>
          ))}
        </div>

        {/* Mobile hamburger */}
        <button
          type="button"
          className={styles.hamburgerBtn}
          aria-label={
            menuOpen ? "Close navigation menu" : "Open navigation menu"
          }
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((p) => !p)}
        >
          <FontAwesomeIcon icon={menuOpen ? faX : faBars} />
        </button>
      </nav>

      {/* Mobile dropdown */}
      <div className={`${styles.mobileMenu} ${menuOpen ? styles.open : ""}`}>
        {links.map((l) => (
          <button
            key={l.to}
            type="button"
            className={styles.mobileItem}
            onClick={() => handleNav(l.to)}
          >
            {l.label}
          </button>
        ))}
      </div>

      {/* Banner */}
      <div
        className={`${styles.upgradeBanner} ${
          auth.bannerOpen ? styles.active : ""
        }`}
        role="status"
        aria-live="polite"
      >
        <div className={styles.bannerInner}>
          <div className={styles.bannerText}>
            <p className={styles.bannerTitle}>You’re out of free generations</p>
            <button
              type="button"
              className={styles.bannerCta}
              onClick={() => handleNav("/#pricing")}
            >
              Upgrade your plan
            </button>
          </div>

          <button
            type="button"
            className={styles.bannerClose}
            aria-label="Dismiss banner"
            onClick={() => auth.setBannerOpen(false)}
          >
            <FontAwesomeIcon icon={faX} />
          </button>
        </div>
      </div>

      {menuOpen && (
        <div
          className={styles.mobileOverlay}
          onClick={() => setMenuOpen(false)}
        />
      )}

      {errorCtx.error && (
        <div className={styles.errorCard} role="alert" aria-live="assertive">
          <p className={styles.errorText}>{errorCtx.error}</p>

          <button
            type="button"
            className={styles.errorClose}
            aria-label="Dismiss error"
            onClick={errorCtx.closeError}
          >
            <FontAwesomeIcon icon={faX} />
          </button>
        </div>
      )}
    </div>
  );
};
