import { useEffect, useState } from "react";
import styles from "./ErrorModal.module.scss";

type ErrorModalProps = {
  error: string;
  isActive: boolean;
};

export const ErrorModal = ({ error, isActive }: ErrorModalProps) => {
  return (
    <div className={`${styles.errorWrapper} ${isActive && styles.active}`}>
      <p className={styles.errorTxt}>{error}</p>
    </div>
  );
};
