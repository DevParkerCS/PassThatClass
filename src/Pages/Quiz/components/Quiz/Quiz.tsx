import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";

import { QuizStatusBar } from "./components/QuizStatusBar/QuizStatusBar";
import { QuizQuestion } from "./components/QuizQuestion/QuizQuestion";
import { QuizButtons } from "./components/QuizButtons/QuizButtons";

import styles from "./Quiz.module.scss";
import { QuizMode } from "../../QuizContent";
import { QuizQuestionType } from "../../../../context/DataContext/types";
import { Spinner } from "../../../../components/Spinner/Spinner";
import { useContentContext } from "../../../../context/DataContext/ContentContext";
import { useErrorContext } from "../../../../context/ErrorContext/ErrorContext";

type QuizProps = {
  mode: QuizMode;
  setMode: React.Dispatch<React.SetStateAction<QuizMode>>;
  setNumCorrect: React.Dispatch<React.SetStateAction<number>>;
  questions: QuizQuestionType[];
  numCorrect: number;
  quizId: string;
  startTime: React.RefObject<number>;
  setTimeSeconds: React.Dispatch<React.SetStateAction<number>>;
};

export const Quiz = ({
  mode,
  setMode,
  setNumCorrect,
  questions,
  numCorrect,
  startTime,
  setTimeSeconds,
  quizId,
}: QuizProps) => {
  const [qIndex, setQIndex] = useState(0);
  const [canGoNext, setCanGoNext] = useState(false);
  const [incorrectIndexes, setIncorrectIndexes] = useState<number[]>([]);
  const [guessedIndexes, setGuessedIndexes] = useState<number[]>([]);
  const [questionsHeight, setQuestionsHeight] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const errorCtx = useErrorContext();

  // ✅ tracks breakpoint (so it updates if user resizes)
  const [isMobile, setIsMobile] = useState(() => window.innerWidth <= 578);

  // ✅ measure THIS inner element, not the flex-stretched wrapper
  const questionsSizerRef = useRef<HTMLDivElement>(null);

  const [searchParams] = useSearchParams();
  const contentCtx = useContentContext();

  const measureQuestionsHeight = () => {
    const el = questionsSizerRef.current;
    if (!el) return;

    // getBoundingClientRect is fine here since this element won't be flex-stretched
    const next = Math.round(el.getBoundingClientRect().height);
    setQuestionsHeight(next);
  };

  useEffect(() => {
    const queryMode = searchParams.get("mode");
    const queryIndex = searchParams.get("attemptIndex");
    if (!queryMode || !queryIndex) return;

    const loadReviewData = async (attemptIndex: string) => {
      setLoading(true);
      try {
        const attempts = await contentCtx.getPastAttempts(quizId);
        const index = parseInt(attemptIndex, 10);
        const attempt = attempts[index];

        setNumCorrect(attempt.num_correct);
        setIncorrectIndexes(attempt.incorrect_indexes);
        setTimeSeconds(attempt.seconds);
        setGuessedIndexes(attempt.guessed_indexes);

        setMode("reviewing");
      } catch (e) {
        errorCtx.setError("Error loading review data");
      } finally {
        setLoading(false);
      }
    };

    loadReviewData(queryIndex);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (mode === "answering") {
      setGuessedIndexes([]);
      setIncorrectIndexes([]);
      setQIndex(0);
    }
  }, [mode]);

  // ✅ re-measure right after render (before paint)
  useLayoutEffect(() => {
    if (loading) return;
    if (isMobile) return;
    measureQuestionsHeight();
  }, [loading, isMobile, mode, qIndex, questions.length]);

  // ✅ observe size changes (shrinks + grows)
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 578);
      measureQuestionsHeight();
    };

    window.addEventListener("resize", handleResize);

    const el = questionsSizerRef.current;
    if (!el) {
      return () => window.removeEventListener("resize", handleResize);
    }

    const ro = new ResizeObserver(() => {
      measureQuestionsHeight();
    });

    ro.observe(el);

    return () => {
      ro.disconnect();
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  return (
    <div className={styles.quizWrapper}>
      {loading ? (
        <div className={styles.loadingWrap}>
          <Spinner size="l" />
        </div>
      ) : (
        <div className={styles.quizInner}>
          <QuizStatusBar qIndex={qIndex} questions={questions} />

          <div
            className={`${styles.quizContent} ${
              mode === "reviewing" ? styles.quizContentReviewing : ""
            }`}
          >
            {mode === "reviewing" && (
              <div
                className={styles.incorrectWrapper}
                style={
                  isMobile
                    ? undefined
                    : {
                        // ✅ prevent “sidebar decides height” on first load
                        height: questionsHeight ?? 0,
                        // optional safety: avoids a flash if something delays measurement
                        visibility:
                          questionsHeight === null ? "hidden" : "visible",
                      }
                }
              >
                <div className={styles.incorrectHeader}>
                  <p className={styles.incorrectTitle}>Incorrect Questions</p>
                  <p className={styles.incorrectSub}>
                    Jump to a missed question.
                  </p>
                </div>

                <div className={styles.incorrectItems}>
                  {incorrectIndexes.map((w) => (
                    <div
                      key={w}
                      className={`${styles.incorrectItem} ${
                        qIndex === w ? styles.incorrectItemActive : ""
                      }`}
                      onClick={() => setQIndex(w)}
                      role="button"
                      tabIndex={0}
                    >
                      <p>Question {w + 1}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className={styles.questionsWrapper}>
              {/* ✅ this is what we measure */}
              <div ref={questionsSizerRef}>
                {questions.map((q, i) => (
                  <QuizQuestion
                    key={q.id}
                    question={q}
                    index={i}
                    qIndex={qIndex}
                    setCanGoNext={setCanGoNext}
                    mode={mode}
                    setNumCorrect={setNumCorrect}
                    setIncorrectIndexes={setIncorrectIndexes}
                    setGuessedIndexes={setGuessedIndexes}
                    guessedIndexes={guessedIndexes}
                  />
                ))}
              </div>
            </div>
          </div>

          <QuizButtons
            qIndex={qIndex}
            setQIndex={setQIndex}
            canGoNext={canGoNext}
            setCanGoNext={setCanGoNext}
            mode={mode}
            setMode={setMode}
            questions={questions}
            numCorrect={numCorrect}
            setTimeSeconds={setTimeSeconds}
            startTime={startTime}
            quizId={quizId}
            incorrectIndexes={incorrectIndexes}
            guessedIndexes={guessedIndexes}
          />
        </div>
      )}
    </div>
  );
};
