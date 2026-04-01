import { render, screen, fireEvent } from "@testing-library/react";
import NavActionButton from "../../components/Navbar/NavActionButton";

describe("NavActionButton", () => {
  test("renders with correct tooltip and icon", () => {
    render(<NavActionButton tooltip="Search" iconClass="fa-solid fa-magnifying-glass" onClick={() => {}} />);
    const button = screen.getByLabelText("Search");
    expect(button).toBeInTheDocument();
    expect(button.querySelector("i")).toHaveClass("fa-solid", "fa-magnifying-glass");
  });

  test("fires onClick when pressed", () => {
    const fn = jest.fn();
    render(<NavActionButton tooltip="Dashboard" iconClass="fa-solid fa-bars" onClick={fn} />);
    fireEvent.click(screen.getByLabelText("Dashboard"));
    expect(fn).toHaveBeenCalledTimes(1);
  });

  test("applies default className", () => {
    render(<NavActionButton tooltip="Search" iconClass="fa-solid fa-magnifying-glass" onClick={() => {}} />);
    expect(screen.getByLabelText("Search")).toHaveClass("btn", "btn--primary", "tooltip");
  });

  test("applies custom className when provided", () => {
    render(<NavActionButton tooltip="Logout" iconClass="fa-solid fa-arrow-right-from-bracket" className="btn btn--logout" onClick={() => {}} />);
    expect(screen.getByLabelText("Logout")).toHaveClass("btn", "btn--logout");
  });
});