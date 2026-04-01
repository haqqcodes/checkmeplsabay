import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import LoginForm from "./LoginForm";

describe("LoginForm", () => {
  const setup = (overrides = {}) => {
    const props = {
      username: "",
      password: "",
      loading: false,
      canSubmit: true,
      onUsernameChange: jest.fn(),
      onPasswordChange: jest.fn(),
      onSubmit: jest.fn((e) => e.preventDefault()),
      onGuest: jest.fn(),
      ...overrides,
    };

    render(<LoginForm {...props} />);
    return props;
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("renders login form fields and buttons", () => {
    setup();

    expect(screen.getByPlaceholderText("e.g. yousefomer")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Your password")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Login" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Continue as guest" })
    ).toBeInTheDocument();
  });

  test("calls onUsernameChange when username input changes", () => {
    const props = setup();

    fireEvent.change(screen.getByPlaceholderText("e.g. yousefomer"), {
      target: { value: "yousef" },
    });

    expect(props.onUsernameChange).toHaveBeenCalledWith("yousef");
  });

  test("calls onPasswordChange when password input changes", () => {
    const props = setup();

    fireEvent.change(screen.getByPlaceholderText("Your password"), {
      target: { value: "Password123" },
    });

    expect(props.onPasswordChange).toHaveBeenCalledWith("Password123");
  });

  test("calls onSubmit when form is submitted", () => {
    const props = setup();

    fireEvent.submit(screen.getByRole("button", { name: "Login" }).closest("form"));

    expect(props.onSubmit).toHaveBeenCalled();
  });

  test("calls onGuest when guest button is clicked", () => {
    const props = setup();

    fireEvent.click(screen.getByRole("button", { name: "Continue as guest" }));

    expect(props.onGuest).toHaveBeenCalled();
  });

  test("shows loading text when loading is true", () => {
    setup({ loading: true });

    expect(
      screen.getByRole("button", { name: "Logging in..." })
    ).toBeInTheDocument();
  });

  test("disables submit button when canSubmit is false", () => {
    setup({ canSubmit: false });

    expect(screen.getByRole("button", { name: "Login" })).toBeDisabled();
  });

  test("renders controlled input values", () => {
    setup({ username: "seed_user", password: "Password123" });

    expect(screen.getByPlaceholderText("e.g. yousefomer")).toHaveValue("seed_user");
    expect(screen.getByPlaceholderText("Your password")).toHaveValue("Password123");
  });
});