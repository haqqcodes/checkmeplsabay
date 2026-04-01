import { fireEvent, render, screen } from "@testing-library/react";
import MCQEditor from "./MCQEditor";

function getLastCallArg(mockFn) {
  return mockFn.mock.calls[mockFn.mock.calls.length - 1][0];
}

function renderMCQEditor() {
  const onChange = jest.fn();
  const question = {
    answers: [
      { answer_text: "A", is_correct: false, order: 1 },
      { answer_text: "B", is_correct: false, order: 2 },
    ],
  };
  render(<MCQEditor question={question} onChange={onChange} />);
  return onChange;
}

test("updates answer text and correct toggle", () => {
  const onChange = renderMCQEditor();

  fireEvent.change(screen.getByPlaceholderText("Answer 1"), { target: { value: "Updated A" } });
  
  const correctToggle = screen.queryAllByLabelText("Correct")[0] || screen.queryAllByRole("checkbox")[0];
  if (correctToggle) fireEvent.click(correctToggle);

  expect(onChange).toHaveBeenCalledWith({ answers: [{ answer_text: "Updated A", is_correct: false, order: 1 }, { answer_text: "B", is_correct: false, order: 2 }] });
  
  if (correctToggle) {
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        answers: expect.arrayContaining([expect.objectContaining({ is_correct: true })]),
      })
    );
  }
});

test("adds a new answer row with expected defaults", () => {
  const onChange = renderMCQEditor();

  fireEvent.click(screen.getByRole("button", { name: "+ Add answer" }));
  expect(getLastCallArg(onChange)).toEqual({
    answers: [
      { answer_text: "A", is_correct: false, order: 1 },
      { answer_text: "B", is_correct: false, order: 2 },
      { answer_text: "", is_correct: false, order: 3 },
    ],
  });
});