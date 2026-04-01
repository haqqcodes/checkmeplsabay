import { render, screen } from "@testing-library/react";
import RecentActivityItem from "../../components/TeacherDashboard/RecentActivityItem";

describe("RecentActivityItem", () => {
  test("renders 'You' when activity is by current user", () => {
    render(
      <RecentActivityItem
        activity={{
          id: 1,
          is_me: true,
          host_name: "Someone Else",
          quiz_title: "Math Quiz",
          status: "active",
          pin: "123456",
        }}
      />
    );

    expect(screen.getByText("You")).toBeInTheDocument();
    expect(screen.getByText("Math Quiz")).toBeInTheDocument();
    expect(screen.getByText(/Status: active/i)).toBeInTheDocument();
    expect(screen.getByText(/PIN: 123456/i)).toBeInTheDocument();
  });

  test("renders host name when activity is not by current user", () => {
    render(
      <RecentActivityItem
        activity={{
          id: 2,
          is_me: false,
          host_name: "Teacher Two",
          quiz_title: "Science Quiz",
          status: "finished",
          pin: "999999",
        }}
      />
    );

    expect(screen.getByText("Teacher Two")).toBeInTheDocument();
    expect(screen.getByText("Science Quiz")).toBeInTheDocument();
    expect(screen.getByText(/Status: finished/i)).toBeInTheDocument();
    expect(screen.getByText(/PIN: 999999/i)).toBeInTheDocument();
  });
});