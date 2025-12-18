import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useShallowMemo } from "../../hooks/useShallowMemo";
import { ErrorState } from "./types";

export const ErrorContext = createContext<ErrorState | null>(null);

export const useErrorContext = (): ErrorState => {
  const ctx = useContext(ErrorContext);
  if (!ctx) {
    throw new Error("useAuthContext must be within DataProvider");
  }
  return ctx;
};

export type ErrorProviderProps = {
  children: ReactNode;
};

export const ErrorProvider = ({ children }: ErrorProviderProps) => {
  const [error, setError] = useState("");
  const timeoutId = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearErrorTimer = () => {
    if (timeoutId.current) {
      clearTimeout(timeoutId.current);
      timeoutId.current = null;
    }
  };

  const closeError = () => {
    clearErrorTimer();
    setError("");
  };

  useEffect(() => {
    clearErrorTimer();

    if (error) {
      timeoutId.current = setTimeout(() => {
        setError("");
        timeoutId.current = null;
      }, 4000);
    }

    return clearErrorTimer;
  }, [error]);

  const authMemo: ErrorState = useShallowMemo({ error, setError, closeError });

  return (
    <ErrorContext.Provider value={authMemo}>{children}</ErrorContext.Provider>
  );
};
