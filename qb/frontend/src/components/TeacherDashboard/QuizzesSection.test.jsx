import { render, screen, fireEvent } from "@testing-library/react";
import QuizzesSection from "../../components/TeacherDashboard/QuizzesSection";

jest.mock("../../components/TeacherDashboard/TeacherDashboardQuizList", () => {
  return function MockTeacherDashboardQuizList({ filteredQuizzes }) {
    return (
      <div data-testid="quiz-list">
        {filteredQuizzes.map((q) => (
          <div key={q.id}>{q.title}</div>
        ))}
      </div>
    );
  };
});

describe("QuizzesSection", () => {
  test("renders heading, search, and child list", () => {
    render(
      <QuizzesSection
        loading={false}
        error=""
        search=""
        setSearch={jest.fn()}
        filteredQuizzes={[{ id: 1, title: "Quiz A" }]}
        busyId={null}
        removeQuiz={jest.fn()}
        onCreateQuiz={jest.fn()}
      />
    );

    expect(screen.getByText("My Quizzes")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Search title...")).toBeInTheDocument();
    expect(screen.getByTestId("quiz-list")).toBeInTheDocument();
    expect(screen.getByText("Quiz A")).toBeInTheDocument();
  });

  test("calls setSearch when input changes", () => {
    const setSearch = jest.fn();

    render(
      <QuizzesSection
        loading={false}
        error=""
        search=""
        setSearch={setSearch}
        filteredQuizzes={[]}
        busyId={null}
        removeQuiz={jest.fn()}
        onCreateQuiz={jest.fn()}
      />
    );

    fireEvent.change(screen.getByPlaceholderText("Search title..."), {
      target: { value: "math" },
    });

    expect(setSearch).toHaveBeenCalledWith("math");
  });

  test("shows error when provided", () => {
    render(
      <QuizzesSection
        loading={false}
        error="Something went wrong"
        search=""
        setSearch={jest.fn()}
        filteredQuizzes={[]}
        busyId={null}
        removeQuiz={jest.fn()}
        onCreateQuiz={jest.fn()}
      />
    );

    expect(screen.getByText("Something went wrong")).toBeInTheDocument();
  });

  test("does not show error when empty", () => {
    render(
      <QuizzesSection
        loading={false}
        error=""
        search=""
        setSearch={jest.fn()}
        filteredQuizzes={[]}
        busyId={null}
        removeQuiz={jest.fn()}
        onCreateQuiz={jest.fn()}
      />
    );

    expect(screen.queryByText("Something went wrong")).not.toBeInTheDocument();
  });

  test("calls onCreateQuiz when create button clicked", () => {
    const onCreateQuiz = jest.fn();

    render(
      <QuizzesSection
        loading={false}
        error=""
        search=""
        setSearch={jest.fn()}
        filteredQuizzes={[]}
        busyId={null}
        removeQuiz={jest.fn()}
        onCreateQuiz={onCreateQuiz}
      />
    );

    fireEvent.click(screen.getByRole("button"));
    expect(onCreateQuiz).toHaveBeenCalled();
  });

  test("disables create button when busy", () => {
    render(
      <QuizzesSection
        loading={false}
        error=""
        search=""
        setSearch={jest.fn()}
        filteredQuizzes={[]}
        busyId={123}
        removeQuiz={jest.fn()}
        onCreateQuiz={jest.fn()}
      />
    );

    expect(screen.getByRole("button")).toBeDisabled();
  });
});