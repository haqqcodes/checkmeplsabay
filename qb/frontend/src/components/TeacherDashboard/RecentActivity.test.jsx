import { render, screen } from "@testing-library/react";
import RecentActivity from "../../components/TeacherDashboard/RecentActivity";

describe("RecentActivity", () => {
  test("renders loading state", () => {
    render(<RecentActivity activities={[]} loading={true} />);
    expect(screen.getByText("Loading recent activity...")).toBeInTheDocument();
  });

  test("renders empty state", () => {
    render(<RecentActivity activities={[]} loading={false} />);
    expect(
      screen.getByText("No recent hosted quizzes yet.")
    ).toBeInTheDocument();
  });

  test("renders activity items", () => {
    const activities = [
      {
        id: 1,
        is_me: true,
        host_name: "Unused",
        quiz_title: "Quiz A",
        status: "waiting",
        pin: "111111",
      },
      {
        id: 2,
        is_me: false,
        host_name: "Friend",
        quiz_title: "Quiz B",
        status: "active",
        pin: "222222",
      },
    ];

    render(<RecentActivity activities={activities} loading={false} />);

    expect(screen.getByText("Quiz A")).toBeInTheDocument();
    expect(screen.getByText("Quiz B")).toBeInTheDocument();
    expect(screen.getByText("Friend")).toBeInTheDocument();
  });
});