import { render, screen, fireEvent } from "@testing-library/react";
import CodeDragDropEditor from "./CodeDragDropEditor";

jest.mock("./TextAreaListEditor", () => ({ label, onChange }) => (
  <button onClick={() => onChange(["new_val"])}>{label}</button>
));

describe("CodeDragDropEditor", () => {
  test("adds a drag item pair and updates code_blocks/correct_order arrays", () => {
    const onChange = jest.fn();
    render(<CodeDragDropEditor question={{}} onChange={onChange} />);

    fireEvent.click(screen.getByText("+ Add item pair"));
    expect(onChange).toHaveBeenCalledWith({ code_blocks: [""], correct_order: [""] });

    fireEvent.click(screen.getByText("Drag items"));
    expect(onChange).toHaveBeenCalledWith({ code_blocks: ["new_val"] });

    fireEvent.click(screen.getByText("Correct order"));
    expect(onChange).toHaveBeenCalledWith({ correct_order: ["new_val"] });
  });
});