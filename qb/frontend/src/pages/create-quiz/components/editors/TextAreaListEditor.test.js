import { render, screen, fireEvent } from "@testing-library/react";
import TextAreaListEditor from "./TextAreaListEditor";

describe("TextAreaListEditor", () => {
  const mockValues = ["Line 1", "Line 2"];
  const mockOnChange = jest.fn();

  it("renders labels and textareas for each value", () => {
    render(
      <TextAreaListEditor
        label="Code Blocks"
        labelPrefix="Block"
        values={mockValues}
        onChange={mockOnChange}
      />
    );

    expect(screen.getByText("Code Blocks")).toBeInTheDocument();
    expect(screen.getByText("Block 1")).toBeInTheDocument();
    expect(screen.getByText("Block 2")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Line 1")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Line 2")).toBeInTheDocument();
  });

  it("calls onChange with updated array when a textarea changes", () => {
    render(
      <TextAreaListEditor
        label="Code Blocks"
        labelPrefix="Block"
        values={mockValues}
        onChange={mockOnChange}
      />
    );

    const firstTextArea = screen.getByDisplayValue("Line 1");
    fireEvent.change(firstTextArea, { target: { value: "New Line 1" } });

    expect(mockOnChange).toHaveBeenCalledWith(["New Line 1", "Line 2"]);
  });
});