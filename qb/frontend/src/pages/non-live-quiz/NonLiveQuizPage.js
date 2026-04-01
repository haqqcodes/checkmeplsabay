import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import Navbar from "../../components/Navbar/Navbar";
import Footer from "../../components/Footer";
import QuizHeader from "./components/QuizHeader";
import QuestionRenderer from "./components/QuestionRenderer";
import AttemptSummary from "./components/AttemptSummary";
import ReviewPanel from "./components/ReviewPanel";
import { useNonLiveQuizAttempt } from "./useNonLiveQuizAttempt";
import {
  getQuestionKey,
  getResultTotalQuestions,
  getSelectionLimit,
  normalizeSelectedIds,
} from "../../utils/nonLiveQuiz";
import "./NonLiveQuizPage.css";

function PageShell({ children }) {
  return (
    <div className="app-wrapper">
      <Navbar />
      <main className="non-live-page">{children}</main>
      <Footer />
    </div>
  );
}

function DashboardCard({ message, onBack }) {
  return (
    <div className="non-live-card">
      <p>{message}</p>
      <button className="btn btn--secondary" onClick={onBack}>
        Back to Dashboard
      </button>
    </div>
  );
}

function ReviewStage({ state, reviewItems, reviewItem }) {
  return (
    <ReviewPanel
      reviewItem={reviewItem}
      reviewIndex={state.reviewIndex}
      totalItems={reviewItems.length}
      onPrevious={() => state.setReviewIndex((value) => Math.max(0, value - 1))}
      onNext={() =>
        state.setReviewIndex((value) =>
          Math.min(reviewItems.length - 1, value + 1)
        )
      }
      onBack={() => state.setReviewMode(false)}
    />
  );
}

function SummaryStage({ state, totalQuestions, onBackToDashboard }) {
  return (
    <AttemptSummary
      result={state.result}
      totalQuestions={totalQuestions}
      showAttempts={state.showAttempts}
      attemptsLoading={state.attemptsLoading}
      attemptsError={state.attemptsError}
      attemptHistory={state.attemptHistory}
      onReview={() => state.setReviewMode(true)}
      onToggleAttempts={state.toggleAttempts}
      onRetry={state.restartQuiz}
      onBackToDashboard={onBackToDashboard}
    />
  );
}

function ResultStage({ state, quiz, onBackToDashboard }) {
  const reviewItems = state.result?.review || [];
  const totalQuestions = getResultTotalQuestions(
    state.result,
    quiz,
    reviewItems
  );
  const reviewItem = reviewItems[state.reviewIndex];

  if (state.reviewMode && reviewItem)
    return (
      <ReviewStage
        state={state}
        reviewItems={reviewItems}
        reviewItem={reviewItem}
      />
    );
  return (
    <SummaryStage
      state={state}
      totalQuestions={totalQuestions}
      onBackToDashboard={onBackToDashboard}
    />
  );
}

function NavigationActions({ state, totalQuestions }) {
  const hasNextQuestion = state.currentIndex < totalQuestions - 1;

  return (
    <div className="non-live-actions">
      <button
        className="btn btn--secondary"
        onClick={() => state.setCurrentIndex((value) => Math.max(0, value - 1))}
        disabled={state.currentIndex === 0 || state.submitting}
      >
        Previous
      </button>
      {hasNextQuestion ? (
        <button
          className="btn btn--secondary"
          onClick={() =>
            state.setCurrentIndex((value) =>
              Math.min(totalQuestions - 1, value + 1)
            )
          }
          disabled={state.submitting}
        >
          Next
        </button>
      ) : (
        <button
          className="btn btn--secondary"
          onClick={state.submitAttempt}
          disabled={state.submitting}
        >
          {state.submitting ? "Submitting..." : "Submit Quiz"}
        </button>
      )}
    </div>
  );
}

function ActiveQuizStage({ state }) {
  const currentKey = getQuestionKey(state.currentQuestion);
  const selectedAnswer = state.answers[currentKey];
  const selectedOptionIds = normalizeSelectedIds(selectedAnswer);
  const selectionLimit = getSelectionLimit(state.currentQuestion);

  return (
    <section className="non-live-card">
      <QuizHeader
        currentIndex={state.currentIndex}
        totalQuestions={state.questions.length}
        answeredCount={state.answeredCount}
      />
      <QuestionRenderer
        question={state.currentQuestion}
        selectedAnswer={selectedAnswer}
        selectedOptionIds={selectedOptionIds}
        selectionLimit={selectionLimit}
        onToggleChoice={state.toggleChoiceAnswer}
        onTypeAnswerChange={state.setQuestionAnswer}
        onDragStart={state.setDragIndex}
        onDropCodeBlock={state.moveCodeBlock}
        onMoveCodeBlock={state.moveCodeBlockByOffset}
      />
      {state.error ? <p className="non-live-error">{state.error}</p> : null}
      <NavigationActions
        state={state}
        totalQuestions={state.questions.length}
      />
    </section>
  );
}

function QuizContent({ state, goDashboard }) {
  if (state.loading)
    return (
      <PageShell>
        <div className="non-live-card">Loading quiz...</div>
      </PageShell>
    );
  if (state.error && !state.quiz)
    return (
      <PageShell>
        <DashboardCard message={state.error} onBack={goDashboard} />
      </PageShell>
    );
  if (state.result)
    return (
      <PageShell>
        <ResultStage
          state={state}
          quiz={state.quiz}
          onBackToDashboard={goDashboard}
        />
      </PageShell>
    );
  if (!state.quiz || state.questions.length === 0) {
    return (
      <PageShell>
        <DashboardCard
          message="This quiz has no questions yet."
          onBack={goDashboard}
        />
      </PageShell>
    );
  }
  return (
    <PageShell>
      <ActiveQuizStage state={state} />
    </PageShell>
  );
}

export default function NonLiveQuizPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const attemptId = searchParams.get("attempt_id");
  const state = useNonLiveQuizAttempt({ quizId: id, attemptId, navigate });
  return (
    <QuizContent
      state={state}
      goDashboard={() => navigate("/dashboard")}
    />
  );
}
