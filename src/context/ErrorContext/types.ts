import { Dispatch, SetStateAction } from "react";

export type ErrorState = {
  setError: Dispatch<SetStateAction<string>>;
  error: string;
  closeError: () => void;
};
