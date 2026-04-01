import { render, screen } from "@testing-library/react";
import TopPicksSection from "../../components/TeacherDashboard/TopPicksSection";

describe("TopPicksSection", () => {
  test("renders section heading and content", () => {
    render(
      <TopPicksSection
        loading={false}
        onHost={jest.fn()}
        quizzes={[
          {
            id: 1,
            title: "Best Quiz",
            question_count: 10,
            recommended_score: 9,
          },
        ]}
      />
    );

    expect(screen.getByText("Top Picks")).toBeInTheDocument();
    expect(screen.getByText("Best Quiz")).toBeInTheDocument();
  });
});