// ClassesContext.tsx

import axios from "axios";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import {
  ClassesById,
  ClassMeta,
  ClassesState,
  DataProviderProps,
} from "./types";
import { fetchClasses } from "./utils";
import { useAuthContext } from "../AuthContext/AuthContext";
import { useShallowMemo } from "../../hooks/useShallowMemo";
import { useErrorContext } from "../ErrorContext/ErrorContext";

export const ClassesContext = createContext<ClassesState | null>(null);

export const useClassesContext = (): ClassesState => {
  const ctx = useContext(ClassesContext);
  if (!ctx) {
    throw new Error("useClassesContext must be within ClassesProvider");
  }
  return ctx;
};

export const ClassesProvider = ({ children }: DataProviderProps) => {
  const [classes, setClasses] = useState<ClassMeta[]>([]);
  const [classesById, setClassesById] = useState<ClassesById>({});
  const [classesLoading, setClassesLoading] = useState(true);
  const [classesError, setClassesError] = useState("");
  const classesFetched = useRef(false);
  const auth = useAuthContext();
  const errorCtx = useErrorContext();

  useEffect(() => {
    if (auth.authMode === "authed" && !classesFetched.current) {
      (async () => {
        classesFetched.current = true;
        try {
          await callClasses();
        } catch (e) {
          classesFetched.current = false;
          errorCtx.setError("Error loading classes");
        }
      })();
    }
  }, [auth.authMode]);

  const resetClassesState = () => {
    setClasses([]);
    setClassesById({});
    setClassesLoading(false);
    setClassesError("");
    classesFetched.current = false;
  };

  useEffect(() => {
    if (!auth.session) {
      resetClassesState();
    }
  }, [auth.session]);

  const callClasses = async () => {
    if (!auth.session?.access_token) {
      setClassesError("Not authenticated");
      return;
    }

    setClassesError("");
    setClassesLoading(true);

    try {
      await fetchClasses(setClassesById, setClasses, auth.session.access_token);
    } catch (err: any) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        await auth.handleLogout();
        return;
      }
      setClassesError("Error getting classes");
      throw err;
    } finally {
      setClassesLoading(false);
    }
  };

  const AddClass = async (name: string) => {
    try {
      const res = await axios.post(
        `${process.env.REACT_APP_BACKEND_API}/classes`,
        { name },
        {
          headers: {
            Authorization: auth.session?.access_token
              ? `Bearer ${auth.session.access_token}`
              : "",
          },
        }
      );
      const classData: ClassMeta = res.data;

      setClasses((prev) => [...prev, classData]);
      setClassesById((prev) => ({ ...prev, [classData.id]: classData }));
    } catch (e) {
      throw new Error("Error Adding New Class");
    }
  };

  const editClass = async (classId: string, newTitle: string) => {
    try {
      const res = await axios.patch(
        `${process.env.REACT_APP_BACKEND_API}/classes/${classId}/edit`,
        { newTitle },
        {
          headers: {
            Authorization: auth.session?.access_token
              ? `Bearer ${auth.session.access_token}`
              : "",
          },
        }
      );
      setClassesById((prev) => ({
        ...prev,
        [classId]: { ...prev[classId], name: newTitle },
      }));
    } catch (e) {
      throw e;
    }
  };

  const deleteClass = async (classId: string) => {
    try {
      const res = await axios.delete(
        `${process.env.REACT_APP_BACKEND_API}/classes/${classId}`,
        {
          headers: {
            Authorization: auth.session?.access_token
              ? `Bearer ${auth.session.access_token}`
              : "",
          },
        }
      );
      setClasses((prev) => prev.filter((p) => p.id !== classId));
      setClassesById((prev) => {
        const { [classId]: _removed, ...rest } = prev;
        return rest;
      });
    } catch (e) {
      throw e;
    }
  };

  const value = useShallowMemo<ClassesState>({
    classes,
    classesById,
    callClasses,
    AddClass,
    editClass,
    deleteClass,
    classesLoading,
    classesError,
    resetClassesState,
  });

  return (
    <ClassesContext.Provider value={value}>{children}</ClassesContext.Provider>
  );
};
