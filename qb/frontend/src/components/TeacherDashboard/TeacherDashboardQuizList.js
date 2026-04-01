import TeacherDashboardQuiz from "./TeacherDashboardQuiz.js";

function TeacherDashboardQuizList({ loading, filteredQuizzes, busyId, removeQuiz }) {
  if (loading) {
    return <p>Loading...</p>;
  }

  if (filteredQuizzes.length === 0) {
    return <p>No quizzes created yet.</p>;
  }

  return (
    <div className="quiz-list">
      {filteredQuizzes.map((quiz) => (
        <TeacherDashboardQuiz
          key={quiz.id}
          quiz={quiz}
          busyId={busyId}
          removeQuiz={removeQuiz}
        />
      ))}
    </div>
  );
}

export default TeacherDashboardQuizList;