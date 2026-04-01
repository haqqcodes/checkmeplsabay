import { render, screen } from "@testing-library/react";
import LeaderboardTable from "./LeaderboardTable";

describe("LeaderboardTable", () => {
  test("shows empty message when leaderboard is empty", () => {
    render(<LeaderboardTable leaderboard={[]} />);
    expect(screen.getByText("No leaderboard entries yet.")).toBeInTheDocument();
  });

  test("renders leaderboard headers", () => {
    const leaderboard = [{ id: 1, rank: 1, display_name: "Alice", score: 100 }];
    render(<LeaderboardTable leaderboard={leaderboard} />);
    expect(screen.getByText("Rank")).toBeInTheDocument();
    expect(screen.getByText("Display Name")).toBeInTheDocument();
    expect(screen.getByText("Score")).toBeInTheDocument();
  });

  test("renders all rank classes correctly (Gold, Silver, Bronze, and Standard)", () => {
    const leaderboard = [
      { id: 1, rank: 1, display_name: "Alice", score: 100 },
      { id: 2, rank: 2, display_name: "Bob", score: 90 },
      { id: 3, rank: 3, display_name: "Charlie", score: 80 },
      { id: 4, rank: 4, display_name: "Dave", score: 70 },
    ];
    const { container } = render(<LeaderboardTable leaderboard={leaderboard} />);
    
    expect(container.querySelector('.leaderboard-rank--gold')).toBeInTheDocument();
    expect(container.querySelector('.leaderboard-rank--silver')).toBeInTheDocument();
    expect(container.querySelector('.leaderboard-rank--bronze')).toBeInTheDocument();
    
    const rank4 = screen.getByText('#4');
    expect(rank4).toHaveClass('leaderboard-rank');
    expect(rank4).not.toHaveClass('leaderboard-rank--gold');
    expect(rank4).not.toHaveClass('leaderboard-rank--silver');
    expect(rank4).not.toHaveClass('leaderboard-rank--bronze');
  });

  test("renders rows even when entries do not have an id", () => {
    const leaderboard = [
      { rank: 1, display_name: "Guest One", score: 55 },
      { rank: 2, display_name: "Guest Two", score: 40 },
    ];
    render(<LeaderboardTable leaderboard={leaderboard} />);
    expect(screen.getByText("Guest One")).toBeInTheDocument();
    expect(screen.getByText("Guest Two")).toBeInTheDocument();
  });
});