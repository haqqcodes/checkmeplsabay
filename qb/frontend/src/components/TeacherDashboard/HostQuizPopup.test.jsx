import { render, screen, fireEvent } from "@testing-library/react";
import HostQuizPopup from "../../components/TeacherDashboard/HostQuizPopup";

describe("HostQuizPopup", () => {
  const quizzes = [
    { id: 1, title: "Quiz One" },
    { id: 2, title: "Quiz Two" },
  ];

  test("renders popup title and quiz options", () => {
    render(
      <HostQuizPopup
        quizzes={quizzes}
        selectedQuizId={null}
        setSelectedQuizId={jest.fn()}
        onClose={jest.fn()}
        onHost={jest.fn()}
      />
    );

    expect(screen.getByText("Select a Quiz to Host")).toBeInTheDocument();
    expect(screen.getByText("Quiz One")).toBeInTheDocument();
    expect(screen.getByText("Quiz Two")).toBeInTheDocument();
  });

  test("calls onClose when close button clicked", () => {
    const onClose = jest.fn();

    render(
      <HostQuizPopup
        quizzes={quizzes}
        selectedQuizId={null}
        setSelectedQuizId={jest.fn()}
        onClose={onClose}
        onHost={jest.fn()}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "✕" }));
    expect(onClose).toHaveBeenCalled();
  });

  test("calls setSelectedQuizId when a quiz is clicked", () => {
    const setSelectedQuizId = jest.fn();

    render(
      <HostQuizPopup
        quizzes={quizzes}
        selectedQuizId={null}
        setSelectedQuizId={setSelectedQuizId}
        onClose={jest.fn()}
        onHost={jest.fn()}
      />
    );

    fireEvent.click(screen.getByText("Quiz Two"));
    expect(setSelectedQuizId).toHaveBeenCalledWith(2);
  });

  test("disables host button when nothing selected", () => {
    render(
      <HostQuizPopup
        quizzes={quizzes}
        selectedQuizId={null}
        setSelectedQuizId={jest.fn()}
        onClose={jest.fn()}
        onHost={jest.fn()}
      />
    );

    expect(
      screen.getByRole("button", { name: "Host Selected Quiz" })
    ).toBeDisabled();
  });

  test("calls onHost with selected quiz id", () => {
    const onHost = jest.fn();

    render(
      <HostQuizPopup
        quizzes={quizzes}
        selectedQuizId={2}
        setSelectedQuizId={jest.fn()}
        onClose={jest.fn()}
        onHost={onHost}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Host Selected Quiz" }));
    expect(onHost).toHaveBeenCalledWith(2);
  });
});