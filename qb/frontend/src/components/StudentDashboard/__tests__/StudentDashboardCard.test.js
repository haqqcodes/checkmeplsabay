import { render, screen } from "@testing-library/react";
import StudentDashboardCard from "../../StudentDashboardCard";

describe("StudentDashboardCard", () => {
  it("renders title and value", () => {
    render(<StudentDashboardCard title="Score" value="99" />);
    expect(screen.getByText("Score")).toBeInTheDocument();
    expect(screen.getByText("99")).toBeInTheDocument();
  });

  it("renders subtitle if provided", () => {
    render(<StudentDashboardCard title="Score" value="99" subtitle="Top 1%" />);
    expect(screen.getByText("Top 1%")).toBeInTheDocument();
  });

  it("does not render subtitle element if not provided", () => {
    const { container } = render(<StudentDashboardCard title="Score" value="99" />);
    expect(container.querySelector(".s-card__subtitle")).not.toBeInTheDocument();
  });
});