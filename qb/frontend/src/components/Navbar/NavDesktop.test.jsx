import { render, screen, fireEvent } from "@testing-library/react";
import NavDesktop from "../../components/Navbar/NavDesktop";

const actions = [
  { key: "dashboard", tooltip: "Dashboard", path: "/dashboard", iconClass: "fa-solid fa-bars" },
  { key: "search", tooltip: "Search", path: "/search", iconClass: "fa-solid fa-magnifying-glass" },
];

describe("NavDesktop", () => {
  test("renders a button for each action", () => {
    render(<NavDesktop actions={actions} onNav={() => {}} onLogout={() => {}} />);
    expect(screen.getByLabelText("Dashboard")).toBeInTheDocument();
    expect(screen.getByLabelText("Search")).toBeInTheDocument();
  });

  test("renders logout button", () => {
    render(<NavDesktop actions={actions} onNav={() => {}} onLogout={() => {}} />);
    expect(screen.getByLabelText("Logout")).toBeInTheDocument();
  });

  test("calls onNav with correct path", () => {
    const onNav = jest.fn();
    render(<NavDesktop actions={actions} onNav={onNav} onLogout={() => {}} />);
    fireEvent.click(screen.getByLabelText("Dashboard"));
    expect(onNav).toHaveBeenCalledWith("/dashboard");
  });

  test("calls onLogout when logout is clicked", () => {
    const onLogout = jest.fn();
    render(<NavDesktop actions={actions} onNav={() => {}} onLogout={onLogout} />);
    fireEvent.click(screen.getByLabelText("Logout"));
    expect(onLogout).toHaveBeenCalledTimes(1);
  });
});