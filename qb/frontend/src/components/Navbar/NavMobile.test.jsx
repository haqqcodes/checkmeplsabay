import { render, screen, fireEvent } from "@testing-library/react";
import NavMobile from "../../components/Navbar/NavMobile";

const actions = [
  { key: "dashboard", tooltip: "Dashboard", path: "/dashboard", iconClass: "fa-solid fa-bars" },
  { key: "search", tooltip: "Search", path: "/search", iconClass: "fa-solid fa-magnifying-glass" },
];

describe("NavMobile", () => {
  test("renders hamburger button", () => {
    render(<NavMobile actions={actions} onNav={() => {}} onLogout={() => {}} />);
    expect(screen.getByLabelText("Open menu")).toBeInTheDocument();
  });

  test("drawer is closed by default", () => {
    render(<NavMobile actions={actions} onNav={() => {}} onLogout={() => {}} />);
    expect(screen.queryByRole("button", { name: "Dashboard" })).not.toBeInTheDocument();
  });

  test("opens drawer on hamburger click", () => {
    render(<NavMobile actions={actions} onNav={() => {}} onLogout={() => {}} />);
    fireEvent.click(screen.getByLabelText("Open menu"));
    expect(screen.getByLabelText("Dashboard")).toBeInTheDocument();
    expect(screen.getByLabelText("Search")).toBeInTheDocument();
    expect(screen.getByLabelText("Logout")).toBeInTheDocument();
  });

  test("closes drawer on second hamburger click", () => {
    render(<NavMobile actions={actions} onNav={() => {}} onLogout={() => {}} />);
    fireEvent.click(screen.getByLabelText("Open menu"));
    fireEvent.click(screen.getByLabelText("Open menu"));
    expect(screen.queryByLabelText("Dashboard")).not.toBeInTheDocument();
  });

  test("calls onNav and closes drawer when action clicked", () => {
    const onNav = jest.fn();
    render(<NavMobile actions={actions} onNav={onNav} onLogout={() => {}} />);
    fireEvent.click(screen.getByLabelText("Open menu"));
    fireEvent.click(screen.getByLabelText("Dashboard"));
    expect(onNav).toHaveBeenCalledWith("/dashboard");
    expect(screen.queryByLabelText("Dashboard")).not.toBeInTheDocument();
  });

  test("calls onLogout and closes drawer when logout clicked", () => {
    const onLogout = jest.fn();
    render(<NavMobile actions={actions} onNav={() => {}} onLogout={onLogout} />);
    fireEvent.click(screen.getByLabelText("Open menu"));
    fireEvent.click(screen.getByLabelText("Logout"));
    expect(onLogout).toHaveBeenCalledTimes(1);
    expect(screen.queryByLabelText("Dashboard")).not.toBeInTheDocument();
  });

  test("closes drawer on outside click", () => {
    render(
      <div>
        <NavMobile actions={actions} onNav={() => {}} onLogout={() => {}} />
        <div data-testid="outside">outside</div>
      </div>
    );
    fireEvent.click(screen.getByLabelText("Open menu"));
    expect(screen.getByLabelText("Dashboard")).toBeInTheDocument();
    fireEvent.mouseDown(screen.getByTestId("outside"));
    expect(screen.queryByLabelText("Dashboard")).not.toBeInTheDocument();
  });
});