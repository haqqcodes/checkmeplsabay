import { render, screen, fireEvent } from "@testing-library/react";
import TopPicksQuiz from "../../components/TeacherDashboard/TopPicksQuiz";

describe("TopPicksQuiz", () => {
  test("renders title, rank, question count, and description", () => {
    render(
      <TopPicksQuiz
        quiz={{
          id: 5,
          title: "Top Quiz",
          question_count: 12,
          description: "Very good quiz",
        }}
        rank={1}
        onHost={jest.fn()}
      />
    );

    expect(screen.getByText("#1")).toBeInTheDocument();
    expect(screen.getByText("Top Quiz")).toBeInTheDocument();
    expect(screen.getByText("Questions: 12")).toBeInTheDocument();
    expect(screen.getByText("Very good quiz")).toBeInTheDocument();
  });

  test("does not render description when missing", () => {
    render(
      <TopPicksQuiz
        quiz={{
          id: 5,
          title: "Top Quiz",
          question_count: 12,
          description: "",
        }}
        rank={2}
        onHost={jest.fn()}
      />
    );

    expect(screen.getByText("#2")).toBeInTheDocument();
    expect(screen.queryByText("Very good quiz")).not.toBeInTheDocument();
  });

  test("calls onHost with quiz id when clicked", () => {
    const onHost = jest.fn();

    render(
      <TopPicksQuiz
        quiz={{
          id: 9,
          title: "Host Me",
          question_count: 6,
          description: "desc",
        }}
        rank={3}
        onHost={onHost}
      />
    );

    fireEvent.click(screen.getByRole("button"));
    expect(onHost).toHaveBeenCalledWith(9);
  });
});