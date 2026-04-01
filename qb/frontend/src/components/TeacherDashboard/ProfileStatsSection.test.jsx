import { render, screen } from "@testing-library/react";
import ProfileStatsSection from "../../components/TeacherDashboard/ProfileStatsSection";

describe("ProfileStatsSection", () => {
  test("renders welcome message and all stat cards", () => {
    render(
      <ProfileStatsSection
        name="Ibrahim"
        stats={{
          total_quizzes: 10,
          public_quizzes: 7,
          private_quizzes: 3,
        }}
      />
    );

    expect(screen.getByText(/Welcome back,/i)).toBeInTheDocument();
    expect(screen.getByText("Ibrahim")).toBeInTheDocument();

    expect(screen.getByText("Total Quizzes")).toBeInTheDocument();
    expect(screen.getByText("Public Quizzes")).toBeInTheDocument();
    expect(screen.getByText("Private Quizzes")).toBeInTheDocument();

    expect(screen.getByText("10")).toBeInTheDocument();
    expect(screen.getByText("7")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
  });
});