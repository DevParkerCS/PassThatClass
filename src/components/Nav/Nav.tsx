import { useNavigate } from "react-router-dom";
import styles from "./Nav.module.scss";
import { useAuthContext } from "../../context/AuthContext/AuthContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBars, faX } from "@fortawesome/free-solid-svg-icons";
import { useEffect, useMemo, useState } from "react";
import logo from "../../assets/logo.png";

export const Nav = () => {
  const auth = useAuthContext();
  const nav = useNavigate();
  const isAuthed = !!auth.session;
  const [menuOpen, setMenuOpen] = useState(false);

  const links = useMemo(() => {
    const items: Array<{ label: string; to: string; show?: boolean }> = [
      { label: "Home", to: "/" },
      { label: "Contact", to: "/contact" },
      isAuthed
        ? { label: "Dashboard", to: "/dashboard" }
        : { label: "Login / Signup", to: "/login" },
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
        <div className={styles.titleWrapper} onClick={() => handleNav("/")}>
          <img className={styles.navImg} src={logo} />
          <h1 className={styles.navTitle}>PassThatClass</h1>
        </div>

        {/* Desktop links */}
        <div className={styles.navItems}>
          {links.map((l) => (
            <p
              key={l.to}
              className={styles.navItem}
              onClick={() => handleNav(l.to)}
            >
              {l.label}
            </p>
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
      >
        <p className={styles.bannerTitle}>You’re out of free generations</p>
        <p onClick={() => handleNav("/#pricing")} className={styles.bannerCta}>
          Upgrade your plan
        </p>

        <FontAwesomeIcon
          icon={faX}
          className={styles.bannerClose}
          onClick={() => auth.setBannerOpen(false)}
        />
      </div>

      {menuOpen && (
        <div
          className={styles.mobileOverlay}
          onClick={() => setMenuOpen(false)}
        />
      )}
    </div>
  );
};
