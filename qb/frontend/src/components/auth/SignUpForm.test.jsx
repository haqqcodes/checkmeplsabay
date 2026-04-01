import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import SignupForm from "./SignUpForm";

describe("SignupForm", () => {
  const setup = (overrides = {}) => {
    const props = {
      email: "",
      username: "",
      displayName: "",
      role: "STUDENT",
      password: "",
      password2: "",
      loading: false,
      canSubmit: true,
      onEmailChange: jest.fn(),
      onUsernameChange: jest.fn(),
      onDisplayNameChange: jest.fn(),
      onRoleChange: jest.fn(),
      onPasswordChange: jest.fn(),
      onPassword2Change: jest.fn(),
      onSubmit: jest.fn((e) => e.preventDefault()),
      ...overrides,
    };

    render(<SignupForm {...props} />);
    return props;
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("renders signup form fields and button", () => {
    setup();

    expect(screen.getByPlaceholderText("you@example.com")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Choose a username")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Shown in the app")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("At least 8 characters")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Re-enter password")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Create account" })
    ).toBeInTheDocument();
  });

  test("calls onEmailChange when email input changes", () => {
    const props = setup();

    fireEvent.change(screen.getByPlaceholderText("you@example.com"), {
      target: { value: "test@example.com" },
    });

    expect(props.onEmailChange).toHaveBeenCalledWith("test@example.com");
  });

  test("calls onUsernameChange when username input changes", () => {
    const props = setup();

    fireEvent.change(screen.getByPlaceholderText("Choose a username"), {
      target: { value: "newuser" },
    });

    expect(props.onUsernameChange).toHaveBeenCalledWith("newuser");
  });

  test("calls onDisplayNameChange when display name input changes", () => {
    const props = setup();

    fireEvent.change(screen.getByPlaceholderText("Shown in the app"), {
      target: { value: "New User" },
    });

    expect(props.onDisplayNameChange).toHaveBeenCalledWith("New User");
  });

  test("calls onRoleChange when role changes", () => {
    const props = setup();

    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "TEACHER" },
    });

    expect(props.onRoleChange).toHaveBeenCalledWith("TEACHER");
  });

  test("calls onPasswordChange when password input changes", () => {
    const props = setup();

    fireEvent.change(screen.getByPlaceholderText("At least 8 characters"), {
      target: { value: "Password123" },
    });

    expect(props.onPasswordChange).toHaveBeenCalledWith("Password123");
  });

  test("calls onPassword2Change when confirm password input changes", () => {
    const props = setup();

    fireEvent.change(screen.getByPlaceholderText("Re-enter password"), {
      target: { value: "Password123" },
    });

    expect(props.onPassword2Change).toHaveBeenCalledWith("Password123");
  });

  test("calls onSubmit when form is submitted", () => {
    const props = setup();

    fireEvent.submit(
      screen.getByRole("button", { name: "Create account" }).closest("form")
    );

    expect(props.onSubmit).toHaveBeenCalled();
  });

  test("shows loading text when loading is true", () => {
    setup({ loading: true });

    expect(
      screen.getByRole("button", { name: "Creating..." })
    ).toBeInTheDocument();
  });

  test("disables submit button when canSubmit is false", () => {
    setup({ canSubmit: false });

    expect(screen.getByRole("button", { name: "Create account" })).toBeDisabled();
  });

  test("renders controlled values correctly", () => {
    setup({
      email: "seed@example.com",
      username: "seeduser",
      displayName: "Seed User",
      role: "TEACHER",
      password: "Password123",
      password2: "Password123",
    });

    expect(screen.getByPlaceholderText("you@example.com")).toHaveValue(
      "seed@example.com"
    );
    expect(screen.getByPlaceholderText("Choose a username")).toHaveValue(
      "seeduser"
    );
    expect(screen.getByPlaceholderText("Shown in the app")).toHaveValue(
      "Seed User"
    );
    expect(screen.getByRole("combobox")).toHaveValue("TEACHER");
    expect(screen.getByPlaceholderText("At least 8 characters")).toHaveValue(
      "Password123"
    );
    expect(screen.getByPlaceholderText("Re-enter password")).toHaveValue(
      "Password123"
    );
  });
});