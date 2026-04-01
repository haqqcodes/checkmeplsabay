import { useNavigate } from "react-router-dom";

function TeacherDashboardQuiz({ quiz, busyId, removeQuiz }) {
  const navigate = useNavigate();

  return (
    <div className="quiz-row">
      <div>
        <div className="quiz-title">{quiz.title}</div>

        <div className="quiz-meta">
          {quiz.is_public ? (
            <span className="badge badge--public">Public</span>
          ) : (
            <span className="badge badge--private">Private</span>
          )}

          <span className="badge">
            {quiz.is_active ? "Active" : "Inactive"}
          </span>

          <span>ID: {quiz.id}</span>

          {typeof quiz.question_count === "number" ? (
            <span>Questions: {quiz.question_count}</span>
          ) : null}

          {typeof quiz.time_limit_per_question === "number" ? (
            <span>Time: {quiz.time_limit_per_question}s</span>
          ) : null}
        </div>

        {quiz.description ? (
          <p style={{ marginTop: 8 }}>{quiz.description}</p>
        ) : null}
      </div>

      <div className="button-column">
        <button
          className="btn btn--secondary"
          onClick={() => navigate(`/teacher/quizzes/${quiz.id}/edit`)}
          disabled={busyId !== null}
        >
          Edit
        </button>

        <button
          className="btn btn--secondary"
          onClick={() => removeQuiz(quiz.id)}
          disabled={busyId !== null}
        >
          {busyId === quiz.id ? "Deleting..." : "Delete"}
        </button>

        <button
          className="btn btn--secondary"
          onClick={() => navigate(`/quizzes/${quiz.id}/leaderboard`)}
          disabled={busyId !== null}
        >
          <i
            className="fa-solid fa-chart-line"
            style={{
              color: "rgb(97, 81, 143)",
              fontSize: "20px",
            }}
          ></i>
        </button>
      </div>
    </div>
  );
}

export default TeacherDashboardQuiz;
