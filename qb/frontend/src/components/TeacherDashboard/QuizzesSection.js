import TeacherDashboardQuizList from "./TeacherDashboardQuizList";
import "./css/QuizzesSection.css";

function QuizzesSection({
  loading,
  error,
  search,
  setSearch,
  filteredQuizzes,
  busyId,
  removeQuiz,
  onCreateQuiz,
}) {
  return (
    <section className="my-quizzes-card big-card">
      <div className="quizzes-header">
        <h2>My Quizzes</h2>

        <div className="button-hold">
          <button
            className="btn btn--secondary"
            onClick={onCreateQuiz}
            disabled={busyId !== null}
          >
            <i
              className="fa-solid fa-pen-to-square"
              style={{ color: "rgb(0, 0, 0)", fontSize: "26px" }}
            ></i>
          </button>
        </div>
      </div>

      <div className="quizzes-search">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search title..."
          className="search-bar"
        />
      </div>

      {error ? <p className="error-text">{error}</p> : null}

      <TeacherDashboardQuizList
        loading={loading}
        filteredQuizzes={filteredQuizzes}
        busyId={busyId}
        removeQuiz={removeQuiz}
      />
    </section>
  );
}

export default QuizzesSection;
