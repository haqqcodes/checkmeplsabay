import React from "react";
import { render, screen } from "@testing-library/react";
import AuthMessage from "./AuthMessage";

describe("AuthMessage", () => {
  test("renders nothing when message is empty", () => {
    const { container } = render(<AuthMessage message="" />);
    expect(container.firstChild).toBeNull();
  });

  test("renders success message when message includes checkmark", () => {
    render(<AuthMessage message="Signup successful ✅ Now login." />);
    expect(screen.getByText("Signup successful ✅ Now login.")).toBeInTheDocument();
  });

  test("renders error message otherwise", () => {
    render(<AuthMessage message="Invalid username or password" />);
    expect(screen.getByText("Invalid username or password")).toBeInTheDocument();
  });
});
