import React, { useEffect, useRef, useState } from "react";
import styles from "./QuizContent.module.scss";
import { Nav } from "../../components/Nav/Nav";
import { Quiz } from "./components/Quiz/Quiz";
import { Results } from "./components/Results/Results";
import { useNavigate, useParams } from "react-router-dom";
import { useAuthContext } from "../../context/AuthContext/AuthContext";
import { QuizQuestionType } from "../../context/DataContext/types";
import { Breadcrumb } from "../../components/Breadcrumb/Breadcrumb";
import { Spinner } from "../../components/Spinner/Spinner";
import { useContentContext } from "../../context/DataContext/ContentContext";

export type QuizMode = "answering" | "reviewing" | "results";

export const QuizContent = () => {
  const [mode, setMode] = useState<QuizMode>("answering");
  const [numCorrect, setNumCorrect] = useState(0);
  const { classId, quizId } = useParams<{ classId: string; quizId: string }>();
  const [questions, setQuestions] = useState<QuizQuestionType[]>([]);
  const [timeSeconds, setTimeSeconds] = useState(0);
  const startTime = useRef(-1);
  const quizzesFetched = useRef(false);
  const auth = useAuthContext();
  const contentCtx = useContentContext();
  const nav = useNavigate();

  // Fetch quiz questions once per mount
  useEffect(() => {
    if (auth.authMode === "authed" && !quizzesFetched.current && quizId) {
      quizzesFetched.current = true;
      (async () => {
        try {
          await contentCtx.callQuizContent(quizId);
        } catch (e) {
          nav(`/dashboard`);
        }
      })();
    }
  }, [auth.authMode, quizId, contentCtx]);

  // Sync questions from context
  useEffect(() => {
    if (quizId && contentCtx.questionsById[quizId]) {
      setQuestions(contentCtx.questionsById[quizId]);
    }
  }, [contentCtx.questionsById, quizId]);

  // Track timer for answering/results
  useEffect(() => {
    if (mode === "answering") {
      setNumCorrect(0);
      startTime.current = Date.now();
    }
  }, [mode]);

  // Redirect if not logged in
  useEffect(() => {
    if (auth.authMode === "anon" || auth.authMode === "recovery") {
      nav("/login");
    }
  }, [auth.authMode, nav]);

  if (!classId || !quizId) {
    return <div>Quiz Not Found</div>;
  }

  const showQuiz = !contentCtx.quizLoading && mode !== "results";

  return (
    <div>
      <Nav />

      <div className={styles.contentWrapper}>
        <div className={styles.breadcrumbWrapper}>
          <Breadcrumb />
        </div>

        {contentCtx.quizLoading && <Spinner txt="Loading Quiz..." size="l" />}

        <div
          className={`${styles.quizWrapper} ${showQuiz ? styles.active : ""}`}
        >
          <Quiz
            mode={mode}
            setMode={setMode}
            setNumCorrect={setNumCorrect}
            questions={questions}
            numCorrect={numCorrect}
            quizId={quizId}
            setTimeSeconds={setTimeSeconds}
            startTime={startTime}
          />
        </div>

        {mode === "results" && (
          <Results
            setMode={setMode}
            numCorrect={numCorrect}
            classId={classId}
            quizId={quizId}
            time={timeSeconds}
            quizLength={questions.length}
          />
        )}
      </div>
    </div>
  );
};
