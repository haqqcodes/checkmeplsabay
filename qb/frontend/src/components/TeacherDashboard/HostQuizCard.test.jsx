import { render, screen, fireEvent } from "@testing-library/react";
import HostQuizCard from "../../components/TeacherDashboard/HostQuizCard";

describe("HostQuizCard", () => {
  test("renders host game button", () => {
    render(<HostQuizCard busyId={null} onOpenHostPopup={jest.fn()} />);
    expect(screen.getByRole("button", { name: "HOST GAME" })).toBeInTheDocument();
  });

  test("calls onOpenHostPopup when clicked", () => {
    const onOpenHostPopup = jest.fn();
    render(<HostQuizCard busyId={null} onOpenHostPopup={onOpenHostPopup} />);

    fireEvent.click(screen.getByRole("button", { name: "HOST GAME" }));
    expect(onOpenHostPopup).toHaveBeenCalled();
  });

  test("disables button when busy", () => {
    render(<HostQuizCard busyId={1} onOpenHostPopup={jest.fn()} />);
    expect(screen.getByRole("button", { name: "HOST GAME" })).toBeDisabled();
  });
});