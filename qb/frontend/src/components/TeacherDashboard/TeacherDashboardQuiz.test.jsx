import { render, screen, fireEvent } from "@testing-library/react";
import TeacherDashboardQuiz from "../../components/TeacherDashboard/TeacherDashboardQuiz";

const mockNavigate = jest.fn();

jest.mock("react-router-dom", () => ({
  ...jest.requireActual("react-router-dom"),
  useNavigate: () => mockNavigate,
}));

describe("TeacherDashboardQuiz", () => {
  const baseQuiz = {
    id: 7,
    title: "Algebra Quiz",
    is_public: true,
    is_active: true,
    question_count: 10,
    time_limit_per_question: 20,
    description: "A quiz about algebra",
  };

  beforeEach(() => {
    mockNavigate.mockClear();
  });

  test("renders public active quiz details", () => {
    render(
      <TeacherDashboardQuiz
        quiz={baseQuiz}
        busyId={null}
        removeQuiz={jest.fn()}
      />
    );

    expect(screen.getByText("Algebra Quiz")).toBeInTheDocument();
    expect(screen.getByText("Public")).toBeInTheDocument();
    expect(screen.getByText("Active")).toBeInTheDocument();
    expect(screen.getByText("ID: 7")).toBeInTheDocument();
    expect(screen.getByText("Questions: 10")).toBeInTheDocument();
    expect(screen.getByText("Time: 20s")).toBeInTheDocument();
    expect(screen.getByText("A quiz about algebra")).toBeInTheDocument();
  });

  test("renders private inactive quiz and hides optional fields when absent", () => {
    render(
      <TeacherDashboardQuiz
        quiz={{
          id: 8,
          title: "Private Quiz",
          is_public: false,
          is_active: false,
          description: "",
        }}
        busyId={null}
        removeQuiz={jest.fn()}
      />
    );

    expect(screen.getByText("Private")).toBeInTheDocument();
    expect(screen.getByText("Inactive")).toBeInTheDocument();
    expect(screen.queryByText(/Questions:/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Time:/)).not.toBeInTheDocument();
  });

  test("navigates to edit page", () => {
    render(
      <TeacherDashboardQuiz
        quiz={baseQuiz}
        busyId={null}
        removeQuiz={jest.fn()}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    expect(mockNavigate).toHaveBeenCalledWith("/teacher/quizzes/7/edit");
  });

  test("calls removeQuiz on delete", () => {
    const removeQuiz = jest.fn();

    render(
      <TeacherDashboardQuiz
        quiz={baseQuiz}
        busyId={null}
        removeQuiz={removeQuiz}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(removeQuiz).toHaveBeenCalledWith(7);
  });

  test("shows Deleting... when busyId matches quiz id", () => {
    render(
      <TeacherDashboardQuiz
        quiz={baseQuiz}
        busyId={7}
        removeQuiz={jest.fn()}
      />
    );

    expect(screen.getByRole("button", { name: "Deleting..." })).toBeDisabled();
  });

  test("navigates to leaderboard page", () => {
    render(
      <TeacherDashboardQuiz
        quiz={baseQuiz}
        busyId={null}
        removeQuiz={jest.fn()}
      />
    );

    const buttons = screen.getAllByRole("button");
    fireEvent.click(buttons[2]);
    expect(mockNavigate).toHaveBeenCalledWith("/quizzes/7/leaderboard");
  });
});