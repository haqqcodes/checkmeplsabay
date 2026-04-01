import { render, screen } from "@testing-library/react";
import RecentActivitySection from "../../components/TeacherDashboard/RecentActivitySection";

describe("RecentActivitySection", () => {
  test("renders section heading and passes content through", () => {
    render(
      <RecentActivitySection
        loading={false}
        activities={[
          {
            id: 1,
            is_me: false,
            host_name: "Friend",
            quiz_title: "History Quiz",
            status: "waiting",
            pin: "333333",
          },
        ]}
      />
    );

    expect(screen.getByText("Recent Activity")).toBeInTheDocument();
    expect(screen.getByText("History Quiz")).toBeInTheDocument();
  });
});