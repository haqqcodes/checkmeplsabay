import { render, screen, fireEvent } from "@testing-library/react";
import AuthTabs from "./AuthTabs";

describe("AuthTabs", () => {
  it("renders tabs and highlights active login tab", () => {
    render(<AuthTabs mode="login" onChange={jest.fn()} />);
    const loginTab = screen.getByRole("button", { name: "Login" });
    const signupTab = screen.getByRole("button", { name: "Signup" });

    expect(loginTab).toHaveClass("active");
    expect(signupTab).not.toHaveClass("active");
  });

  it("renders tabs and highlights active signup tab", () => {
    render(<AuthTabs mode="signup" onChange={jest.fn()} />);
    const loginTab = screen.getByRole("button", { name: "Login" });
    const signupTab = screen.getByRole("button", { name: "Signup" });

    expect(signupTab).toHaveClass("active");
    expect(loginTab).not.toHaveClass("active");
  });

  it("calls onChange when tabs are clicked", () => {
    const mockOnChange = jest.fn();
    render(<AuthTabs mode="login" onChange={mockOnChange} />);
    
    fireEvent.click(screen.getByRole("button", { name: "Signup" }));
    expect(mockOnChange).toHaveBeenCalledWith("signup");

    fireEvent.click(screen.getByRole("button", { name: "Login" }));
    expect(mockOnChange).toHaveBeenCalledWith("login");
  });
});