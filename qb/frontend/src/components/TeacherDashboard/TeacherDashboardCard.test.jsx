import { render, screen } from "@testing-library/react";
import TeacherDashboardCard from "../../components/TeacherDashboard/TeacherDashboardCard";

describe("TeacherDashboardCard", () => {
  test("renders title, value, and subtitle", () => {
    render(
      <TeacherDashboardCard
        title="Total Quizzes"
        value={12}
        subtitle="Created by you"
      />
    );

    expect(screen.getByText("Total Quizzes")).toBeInTheDocument();
    expect(screen.getByText("12")).toBeInTheDocument();
    expect(screen.getByText("Created by you")).toBeInTheDocument();
  });

  test("does not render subtitle when missing", () => {
    render(<TeacherDashboardCard title="Public Quizzes" value={5} />);

    expect(screen.getByText("Public Quizzes")).toBeInTheDocument();
    expect(screen.getByText("5")).toBeInTheDocument();
    expect(screen.queryByText("Created by you")).not.toBeInTheDocument();
  });
});