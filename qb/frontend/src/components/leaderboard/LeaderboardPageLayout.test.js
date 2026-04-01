import { fireEvent, render, screen } from "@testing-library/react";
import LeaderboardPageLayout from "./LeaderboardPageLayout";

jest.mock(
  "../Navbar/Navbar",
  () =>
    function MockNavbar() {
      return <div>Mock Navbar</div>;
    }
);

jest.mock(
  "../Footer",
  () =>
    function MockFooter() {
      return <div>Mock Footer</div>;
    }
);

describe("LeaderboardPageLayout", () => {
  test("renders title, subtitle, and children", () => {
    render(
      <LeaderboardPageLayout
        title="Global Leaderboard"
        subtitle="Top players across all quizzes"
        onBack={jest.fn()}
        loading={false}
        error=""
      >
        <div>Leaderboard content</div>
      </LeaderboardPageLayout>
    );

    expect(screen.getByText("Global Leaderboard")).toBeInTheDocument();
    expect(
      screen.getByText("Top players across all quizzes")
    ).toBeInTheDocument();
    expect(screen.getByText("Leaderboard content")).toBeInTheDocument();
  });

  test("renders back button and calls handler", () => {
    const handleBack = jest.fn();

    render(
      <LeaderboardPageLayout
        title="Quiz Leaderboard"
        subtitle="Quiz ID: 48"
        onBack={handleBack}
        loading={false}
        error=""
      >
        <div>Leaderboard content</div>
      </LeaderboardPageLayout>
    );

    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(handleBack).toHaveBeenCalledTimes(1);
  });

  test("shows loading state", () => {
    render(
      <LeaderboardPageLayout
        title="Session Leaderboard"
        subtitle="Game PIN: 153270"
        onBack={jest.fn()}
        loading={true}
        error=""
      >
        <div>Leaderboard content</div>
      </LeaderboardPageLayout>
    );

    expect(screen.getByText("Loading leaderboard...")).toBeInTheDocument();
    expect(screen.queryByText("Leaderboard content")).not.toBeInTheDocument();
  });

  test("shows error state", () => {
    render(
      <LeaderboardPageLayout
        title="Session Leaderboard"
        subtitle="Game PIN: 153270"
        onBack={jest.fn()}
        loading={false}
        error="Failed to load leaderboard."
      >
        <div>Leaderboard content</div>
      </LeaderboardPageLayout>
    );

    expect(screen.getByText("Failed to load leaderboard.")).toBeInTheDocument();
    expect(screen.queryByText("Leaderboard content")).not.toBeInTheDocument();
  });
});
