import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import AuthPage from "./AuthPage";
import useAuthPage from "../hooks/useAuthPage";

const mockNavigate = jest.fn();

jest.mock(
  "react-router-dom",
  () => ({
    MemoryRouter: ({ children }) => children,
    useNavigate: () => mockNavigate,
  }),
  { virtual: true }
);

jest.mock("../components/Navbar/Navbar", () => () => <div>Navbar</div>);
jest.mock("../components/Footer", () => () => <div>Footer</div>);
jest.mock("../hooks/useAuthPage", () => jest.fn());

describe("AuthPage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("renders login form in login mode", () => {
    useAuthPage.mockReturnValue({
      mode: "login",
      form: { username: "user1", password: "Password123" },
      message: "",
      loading: false,
      canSubmit: true,
      updateField: jest.fn(),
      switchMode: jest.fn(),
      handleLogin: jest.fn(),
      handleSignup: jest.fn(),
    });

    render(
      <MemoryRouter>
        <AuthPage />
      </MemoryRouter>
    );

    expect(screen.getByRole("heading", { name: "Login" })).toBeInTheDocument();
    expect(
      screen.getByText("Welcome back. Enter your details to continue.")
    ).toBeInTheDocument();
    expect(screen.getByPlaceholderText("e.g. yousefomer")).toHaveValue("user1");
    expect(screen.getByPlaceholderText("Your password")).toHaveValue("Password123");
    expect(
      screen.getByRole("button", { name: "Continue as guest" })
    ).toBeInTheDocument();
  });

  test("renders signup form in signup mode", () => {
    useAuthPage.mockReturnValue({
      mode: "signup",
      form: {
        email: "test@example.com",
        username: "user1",
        displayName: "User One",
        role: "STUDENT",
        password: "Password123",
        password2: "Password123",
      },
      message: "",
      loading: false,
      canSubmit: true,
      updateField: jest.fn(),
      switchMode: jest.fn(),
      handleLogin: jest.fn(),
      handleSignup: jest.fn(),
    });

    render(
      <MemoryRouter>
        <AuthPage />
      </MemoryRouter>
    );

    expect(screen.getByRole("heading", { name: "Signup" })).toBeInTheDocument();
    expect(
      screen.getByText("Create an account to save results and manage quizzes.")
    ).toBeInTheDocument();
    expect(screen.getByPlaceholderText("you@example.com")).toHaveValue(
      "test@example.com"
    );
    expect(screen.getByPlaceholderText("Choose a username")).toHaveValue("user1");
    expect(screen.getByPlaceholderText("Shown in the app")).toHaveValue("User One");
    expect(screen.getByRole("combobox")).toHaveValue("STUDENT");
    expect(screen.getByPlaceholderText("At least 8 characters")).toHaveValue(
      "Password123"
    );
    expect(screen.getByPlaceholderText("Re-enter password")).toHaveValue(
      "Password123"
    );
  });

  test("switches mode when signup tab clicked", () => {
    const switchMode = jest.fn();

    useAuthPage.mockReturnValue({
      mode: "login",
      form: { username: "", password: "" },
      message: "",
      loading: false,
      canSubmit: false,
      updateField: jest.fn(),
      switchMode,
      handleLogin: jest.fn(),
      handleSignup: jest.fn(),
    });

    render(
      <MemoryRouter>
        <AuthPage />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole("button", { name: "Signup" }));
    expect(switchMode).toHaveBeenCalledWith("signup");
  });

  test("switches mode when login tab clicked", () => {
    const switchMode = jest.fn();

    useAuthPage.mockReturnValue({
      mode: "signup",
      form: {
        email: "",
        username: "",
        displayName: "",
        role: "STUDENT",
        password: "",
        password2: "",
      },
      message: "",
      loading: false,
      canSubmit: false,
      updateField: jest.fn(),
      switchMode,
      handleLogin: jest.fn(),
      handleSignup: jest.fn(),
    });

    render(
      <MemoryRouter>
        <AuthPage />
      </MemoryRouter>
    );

    fireEvent.click(screen.getAllByRole("button", { name: "Login" })[0]);
    expect(switchMode).toHaveBeenCalledWith("login");
  });

  test("renders auth message when message exists", () => {
    useAuthPage.mockReturnValue({
      mode: "login",
      form: { username: "", password: "" },
      message: "Invalid username or password",
      loading: false,
      canSubmit: false,
      updateField: jest.fn(),
      switchMode: jest.fn(),
      handleLogin: jest.fn(),
      handleSignup: jest.fn(),
    });

    render(
      <MemoryRouter>
        <AuthPage />
      </MemoryRouter>
    );

    expect(
      screen.getByText("Invalid username or password")
    ).toBeInTheDocument();
  });

  test("passes updated field values through login form handlers", () => {
    const updateField = jest.fn();

    useAuthPage.mockReturnValue({
      mode: "login",
      form: { username: "", password: "" },
      message: "",
      loading: false,
      canSubmit: true,
      updateField,
      switchMode: jest.fn(),
      handleLogin: jest.fn(),
      handleSignup: jest.fn(),
    });

    render(
      <MemoryRouter>
        <AuthPage />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByPlaceholderText("e.g. yousefomer"), {
      target: { value: "newuser" },
    });
    fireEvent.change(screen.getByPlaceholderText("Your password"), {
      target: { value: "Password123" },
    });

    expect(updateField).toHaveBeenCalledWith("username", "newuser");
    expect(updateField).toHaveBeenCalledWith("password", "Password123");
  });

  test("passes updated field values through signup form handlers", () => {
    const updateField = jest.fn();

    useAuthPage.mockReturnValue({
      mode: "signup",
      form: {
        email: "",
        username: "",
        displayName: "",
        role: "STUDENT",
        password: "",
        password2: "",
      },
      message: "",
      loading: false,
      canSubmit: true,
      updateField,
      switchMode: jest.fn(),
      handleLogin: jest.fn(),
      handleSignup: jest.fn(),
    });

    render(
      <MemoryRouter>
        <AuthPage />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByPlaceholderText("you@example.com"), {
      target: { value: "test@example.com" },
    });
    fireEvent.change(screen.getByPlaceholderText("Choose a username"), {
      target: { value: "user1" },
    });
    fireEvent.change(screen.getByPlaceholderText("Shown in the app"), {
      target: { value: "User One" },
    });
    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "TEACHER" },
    });
    fireEvent.change(screen.getByPlaceholderText("At least 8 characters"), {
      target: { value: "Password123" },
    });
    fireEvent.change(screen.getByPlaceholderText("Re-enter password"), {
      target: { value: "Password123" },
    });

    expect(updateField).toHaveBeenCalledWith("email", "test@example.com");
    expect(updateField).toHaveBeenCalledWith("username", "user1");
    expect(updateField).toHaveBeenCalledWith("displayName", "User One");
    expect(updateField).toHaveBeenCalledWith("role", "TEACHER");
    expect(updateField).toHaveBeenCalledWith("password", "Password123");
    expect(updateField).toHaveBeenCalledWith("password2", "Password123");
  });

  test("calls handleLogin on login form submit", () => {
    const handleLogin = jest.fn((e) => e.preventDefault());

    useAuthPage.mockReturnValue({
      mode: "login",
      form: { username: "", password: "" },
      message: "",
      loading: false,
      canSubmit: true,
      updateField: jest.fn(),
      switchMode: jest.fn(),
      handleLogin,
      handleSignup: jest.fn(),
    });

    render(
      <MemoryRouter>
        <AuthPage />
      </MemoryRouter>
    );

    fireEvent.submit(screen.getAllByRole("button", { name: "Login" })[1].closest("form"));
    expect(handleLogin).toHaveBeenCalled();
  });

  test("calls handleSignup on signup form submit", () => {
    const handleSignup = jest.fn((e) => e.preventDefault());

    useAuthPage.mockReturnValue({
      mode: "signup",
      form: {
        email: "",
        username: "",
        displayName: "",
        role: "STUDENT",
        password: "",
        password2: "",
      },
      message: "",
      loading: false,
      canSubmit: true,
      updateField: jest.fn(),
      switchMode: jest.fn(),
      handleLogin: jest.fn(),
      handleSignup,
    });

    render(
      <MemoryRouter>
        <AuthPage />
      </MemoryRouter>
    );

    fireEvent.submit(
      screen.getByRole("button", { name: "Create account" }).closest("form")
    );
    expect(handleSignup).toHaveBeenCalled();
  });

  test("guest button navigates to join page", () => {
    useAuthPage.mockReturnValue({
      mode: "login",
      form: { username: "", password: "" },
      message: "",
      loading: false,
      canSubmit: true,
      updateField: jest.fn(),
      switchMode: jest.fn(),
      handleLogin: jest.fn(),
      handleSignup: jest.fn(),
    });

    render(
      <MemoryRouter>
        <AuthPage />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole("button", { name: "Continue as guest" }));
    expect(mockNavigate).toHaveBeenCalledWith("/join");
  });
});