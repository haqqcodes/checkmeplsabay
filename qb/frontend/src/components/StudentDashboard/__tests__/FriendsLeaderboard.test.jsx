import { render, screen } from "@testing-library/react";
import { FriendsLeaderboard } from "../FriendsLeaderboard";

describe("FriendsLeaderboard", () => {
  it("renders empty leaderboard message when no entries", () => {
    const { container } = render(<FriendsLeaderboard leaderboard={[]} />);
    const rows = container.querySelectorAll(".leaderboard-row-dashboard");
    expect(rows).toHaveLength(0);
    
    expect(screen.getByText("You have no friends with any live quizzes played right now")).toBeInTheDocument();
  });

  it("renders each entry with rank, name and score", () => {
    const mockLeaderboard = [
      { id: 1, username: "alice123", display_name: "Alice", total_score: 1500, rank: 1 },
      { id: 2, username: "bob456", display_name: "Bob", total_score: 1200, rank: 2 },
    ];
    render(<FriendsLeaderboard leaderboard={mockLeaderboard} />);

    expect(screen.getByText("Alice")).toBeInTheDocument();
    expect(screen.getByText("Bob")).toBeInTheDocument();

    expect(screen.getByText("#1")).toBeInTheDocument();
    expect(screen.getByText("#2")).toBeInTheDocument();

    expect(screen.getByText("1500 pts")).toBeInTheDocument();
    expect(screen.getByText("1200 pts")).toBeInTheDocument();
  });
});