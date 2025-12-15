import { useEffect, useState } from "react";
import { Nav } from "../../../components/Nav/Nav";
import { Input } from "../Authentication";
import styles from "../Authentication.module.scss";
import { useNavigate } from "react-router-dom";
import { useAuthContext } from "../../../context/AuthContext/AuthContext";

export const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const auth = useAuthContext();
  const nav = useNavigate();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    auth.sendReset(email);
    setSent(true);
  };

  return (
    <div>
      <Nav />

      <div className={styles.authWrapper}>
        <div className={styles.titleWrapper}>
          <p className={styles.authTitle}>Forgot Password?</p>
          {sent ? (
            <p className={styles.subtitle}>
              If An Account With That Email Exists You Will Have Recieved An
              Email To Reset Your Password
            </p>
          ) : (
            <p className={styles.subtitle}>
              Enter your email and we will send you a link to reset your
              password
            </p>
          )}
        </div>

        {!sent && (
          <form onSubmit={handleSubmit}>
            <Input
              setValue={setEmail}
              placeholder="Email"
              title="Email"
              value={email}
              type="email"
            />

            <button className={styles.inputBtn}>Send Email</button>
          </form>
        )}

        <p className={styles.ctaTxt}>
          Have An Account?{" "}
          <span onClick={() => nav("/login")} className={styles.cta}>
            Log In
          </span>
        </p>
      </div>
    </div>
  );
};
