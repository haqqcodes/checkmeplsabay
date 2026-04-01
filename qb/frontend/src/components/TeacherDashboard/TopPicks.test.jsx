import { render, screen, fireEvent } from "@testing-library/react";
import TopPicks from "../../components/TeacherDashboard/TopPicks";

describe("TopPicks", () => {
  test("renders loading state", () => {
    render(<TopPicks quizzes={[]} loading={true} onHost={jest.fn()} />);
    expect(screen.getByText("Loading top picks...")).toBeInTheDocument();
  });

  test("renders empty state when no recommended quizzes", () => {
    render(
      <TopPicks
        quizzes={[
          { id: 1, title: "A", recommended_score: undefined },
          { id: 2, title: "B" },
        ]}
        loading={false}
        onHost={jest.fn()}
      />
    );

    expect(
      screen.getByText("No recommended quizzes available yet.")
    ).toBeInTheDocument();
  });

  test("renders top picks sorted by recommended_score descending", () => {
    render(
      <TopPicks
        loading={false}
        onHost={jest.fn()}
        quizzes={[
          { id: 1, title: "Low", question_count: 3, recommended_score: 1 },
          { id: 2, title: "High", question_count: 5, recommended_score: 10 },
          { id: 3, title: "Mid", question_count: 4, recommended_score: 5 },
        ]}
      />
    );

    const buttons = screen.getAllByRole("button");
    expect(buttons[0]).toHaveTextContent("High");
    expect(buttons[1]).toHaveTextContent("Mid");
    expect(buttons[2]).toHaveTextContent("Low");
  });

  test("limits list to 15 items", () => {
    const quizzes = Array.from({ length: 20 }, (_, i) => ({
      id: i + 1,
      title: `Quiz ${i + 1}`,
      question_count: i + 1,
      recommended_score: 100 - i,
    }));

    render(<TopPicks quizzes={quizzes} loading={false} onHost={jest.fn()} />);

    expect(screen.getAllByRole("button")).toHaveLength(15);
  });

  test("passes onHost down to rows", () => {
    const onHost = jest.fn();

    render(
      <TopPicks
        loading={false}
        onHost={onHost}
        quizzes={[
          {
            id: 99,
            title: "Clickable",
            question_count: 8,
            recommended_score: 7,
          },
        ]}
      />
    );

    fireEvent.click(screen.getByRole("button"));
    expect(onHost).toHaveBeenCalledWith(99);
  });
});