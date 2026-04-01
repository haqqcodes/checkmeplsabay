import { fireEvent, render, screen } from "@testing-library/react";
import LeaderboardPagination from "./LeaderboardPagination";

describe("LeaderboardPagination", () => {
  test("does not render when there is only one page", () => {
    const { container } = render(
      <LeaderboardPagination
        page={1}
        totalPages={1}
        onPrevious={jest.fn()}
        onNext={jest.fn()}
      />
    );

    expect(container).toBeEmptyDOMElement();
  });

  test("renders current page text", () => {
    render(
      <LeaderboardPagination
        page={2}
        totalPages={5}
        onPrevious={jest.fn()}
        onNext={jest.fn()}
      />
    );

    expect(screen.getByText("Page 2 of 5")).toBeInTheDocument();
  });

  test("disables previous button on first page", () => {
    render(
      <LeaderboardPagination
        page={1}
        totalPages={3}
        onPrevious={jest.fn()}
        onNext={jest.fn()}
      />
    );

    expect(
      screen.getByRole("button", { name: "Previous" })
    ).toBeDisabled();

    expect(
      screen.getByRole("button", { name: "Next" })
    ).not.toBeDisabled();
  });

  test("disables next button on last page", () => {
    render(
      <LeaderboardPagination
        page={3}
        totalPages={3}
        onPrevious={jest.fn()}
        onNext={jest.fn()}
      />
    );

    expect(
      screen.getByRole("button", { name: "Next" })
    ).toBeDisabled();

    expect(
      screen.getByRole("button", { name: "Previous" })
    ).not.toBeDisabled();
  });

  test("calls handlers when buttons are clicked", () => {
    const handlePrevious = jest.fn();
    const handleNext = jest.fn();

    render(
      <LeaderboardPagination
        page={2}
        totalPages={3}
        onPrevious={handlePrevious}
        onNext={handleNext}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Previous" }));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    expect(handlePrevious).toHaveBeenCalledTimes(1);
    expect(handleNext).toHaveBeenCalledTimes(1);
  });
});