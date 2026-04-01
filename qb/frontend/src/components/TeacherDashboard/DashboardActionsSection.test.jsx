import { render, screen, fireEvent } from "@testing-library/react";
import DashboardActionsSection from "../../components/TeacherDashboard/DashboardActionsSection";

describe("DashboardActionsSection", () => {
  test("renders both action cards", () => {
    render(
      <DashboardActionsSection
        busyId={null}
        onRandomHost={jest.fn()}
        onRefresh={jest.fn()}
      />
    );

    expect(screen.getByText("Random Quiz")).toBeInTheDocument();
    expect(screen.getByText("Refresh")).toBeInTheDocument();
    expect(screen.getAllByRole("button")).toHaveLength(2);
  });

  test("calls action handlers", () => {
    const onRandomHost = jest.fn();
    const onRefresh = jest.fn();

    render(
      <DashboardActionsSection
        busyId={null}
        onRandomHost={onRandomHost}
        onRefresh={onRefresh}
      />
    );

    const buttons = screen.getAllByRole("button");
    fireEvent.click(buttons[0]);
    fireEvent.click(buttons[1]);

    expect(onRandomHost).toHaveBeenCalled();
    expect(onRefresh).toHaveBeenCalled();
  });

  test("disables both buttons when busy", () => {
    render(
      <DashboardActionsSection
        busyId={99}
        onRandomHost={jest.fn()}
        onRefresh={jest.fn()}
      />
    );

    const buttons = screen.getAllByRole("button");
    expect(buttons[0]).toBeDisabled();
    expect(buttons[1]).toBeDisabled();
  });
});