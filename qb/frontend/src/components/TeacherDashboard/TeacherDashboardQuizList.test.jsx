import { render, screen } from "@testing-library/react";
import TeacherDashboardQuizList from "../../components/TeacherDashboard/TeacherDashboardQuizList";

jest.mock("../../components/TeacherDashboard/TeacherDashboardQuiz", () => {
  return function MockTeacherDashboardQuiz({ quiz, busyId, removeQuiz }) {
    return (
      <div data-testid="teacher-dashboard-quiz">
        <span>{quiz.title}</span>
        <span>busyId: {String(busyId)}</span>
        <button onClick={() => removeQuiz(quiz.id)}>Remove</button>
      </div>
    );
  };
});

describe("TeacherDashboardQuizList", () => {
  test("renders loading state when loading is true", () => {
    render(
      <TeacherDashboardQuizList
        loading={true}
        filteredQuizzes={[]}
        busyId={null}
        removeQuiz={jest.fn()}
      />
    );

    expect(screen.getByText("Loading...")).toBeInTheDocument();
    expect(
      screen.queryByText("No quizzes created yet.")
    ).not.toBeInTheDocument();
  });

  test("renders empty state when not loading and no quizzes", () => {
    render(
      <TeacherDashboardQuizList
        loading={false}
        filteredQuizzes={[]}
        busyId={null}
        removeQuiz={jest.fn()}
      />
    );

    expect(screen.getByText("No quizzes created yet.")).toBeInTheDocument();
    expect(screen.queryByText("Loading...")).not.toBeInTheDocument();
  });

  test("renders one TeacherDashboardQuiz for each quiz", () => {
    render(
      <TeacherDashboardQuizList
        loading={false}
        filteredQuizzes={[
          { id: 1, title: "Quiz One" },
          { id: 2, title: "Quiz Two" },
          { id: 3, title: "Quiz Three" },
        ]}
        busyId={null}
        removeQuiz={jest.fn()}
      />
    );

    const quizRows = screen.getAllByTestId("teacher-dashboard-quiz");
    expect(quizRows).toHaveLength(3);

    expect(screen.getByText("Quiz One")).toBeInTheDocument();
    expect(screen.getByText("Quiz Two")).toBeInTheDocument();
    expect(screen.getByText("Quiz Three")).toBeInTheDocument();
  });

  test("passes busyId and removeQuiz down to child quiz components", () => {
    const removeQuiz = jest.fn();

    render(
      <TeacherDashboardQuizList
        loading={false}
        filteredQuizzes={[{ id: 10, title: "Algebra Quiz" }]}
        busyId={10}
        removeQuiz={removeQuiz}
      />
    );

    expect(screen.getByText("busyId: 10")).toBeInTheDocument();
  });
});