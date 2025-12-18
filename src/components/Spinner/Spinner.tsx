import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import styles from "./Spinner.module.scss";
import { faSpinner } from "@fortawesome/free-solid-svg-icons";

type SpinnerProps = {
  txt?: string;
  size: Size;
  dark?: boolean;
};

type Size = "l" | "m" | "s";

export const Spinner = ({ txt, size, dark = false }: SpinnerProps) => {
  return (
    <div className={styles.wrapper}>
      <FontAwesomeIcon
        className={`${styles.spinner} ${dark && styles.dark} ${styles[size]}`}
        icon={faSpinner}
      />
      <p className={styles.spinnerTxt}>{txt}</p>
    </div>
  );
};
