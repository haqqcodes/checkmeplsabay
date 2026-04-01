import React from "react";
import { render, screen } from "@testing-library/react";
import AuthHeader from "./AuthHeader";

describe("AuthHeader", () => {
  test("renders login copy", () => {
    render(<AuthHeader mode="login" />);
    expect(screen.getByText("Login")).toBeInTheDocument();
    expect(
      screen.getByText("Welcome back. Enter your details to continue.")
    ).toBeInTheDocument();
  });

  test("renders signup copy", () => {
    render(<AuthHeader mode="signup" />);
    expect(screen.getByText("Signup")).toBeInTheDocument();
    expect(
      screen.getByText("Create an account to save results and manage quizzes.")
    ).toBeInTheDocument();
  });
});
