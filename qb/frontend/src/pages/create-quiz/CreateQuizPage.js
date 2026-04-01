import { useNavigate, useParams } from "react-router-dom";
import Navbar from "../../components/Navbar/Navbar";
import Footer from "../../components/Footer";
import QuestionList from "./components/QuestionList";
import QuizMetaForm from "./components/QuizMetaForm";
import QuizSummary from "./components/QuizSummary";
import { useQuizBuilder } from "./useQuizBuilder";
import "./CreateQuizPage.css";

function PageHeader({ id, onBack }) {
  return (
    <div className="create-header">
      <div>
        <h1>{id ? "Edit Quiz" : "Create Quiz"}</h1>
        <p className="create-subtitle">
          Build and organize quiz questions in one place.
        </p>
      </div>
      <div className="create-header-actions">
        <button type="button" className="btn btn--secondary" onClick={onBack}>
          Back
        </button>
      </div>
    </div>
  );
}

function BuilderForm({ id, builder }) {
  const submitLabel = id ? "Save Changes" : "Create Quiz";

  return (
    <form
      id="quiz-builder-form"
      className="card create-card create-form"
      onSubmit={builder.submitQuiz}
    >
      <QuizMetaForm
        quiz={builder.quiz}
        onFieldChange={builder.setQuizField}
        onToggleTag={builder.toggleTag}
      />
      <QuestionList
        questions={builder.quiz.questions_payload}
        onAddQuestion={builder.addQuestion}
        onUpdateQuestion={builder.updateQuestion}
        onRemoveQuestion={builder.removeQuestion}
      />
      {builder.err ? <p className="create-error">{builder.err}</p> : null}
      {builder.msg ? <p className="create-success">{builder.msg}</p> : null}
      <button type="submit" className="btn create-primary">
        {submitLabel}
      </button>
    </form>
  );
}

export default function CreateQuizPage() {
  const nav = useNavigate();
  const { id } = useParams();
  const builder = useQuizBuilder({ id, nav });

  return (
    <div className="page create-quiz-page">
      <Navbar />
      <main className="create-main">
        <PageHeader id={id} onBack={() => nav("/dashboard")} />
        {builder.loading ? (
          <div className="card create-card">Loading quiz…</div>
        ) : (
          <div className="create-layout">
            <BuilderForm id={id} builder={builder} />
            <QuizSummary quiz={builder.quiz} id={id} />
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
