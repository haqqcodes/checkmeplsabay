import { fireEvent, render, screen } from "@testing-library/react";
import TypeAnswerEditor from "./TypeAnswerEditor";

function getLastCallArg(mockFn) {
  return mockFn.mock.calls[mockFn.mock.calls.length - 1][0];
}

function renderTypeAnswerEditor() {
  const onChange = jest.fn();
  const question = { correct_answers: ["first answer"] };
  render(<TypeAnswerEditor question={question} onChange={onChange} />);
  return onChange;
}

test("updates accepted answer text", () => {
  const onChange = renderTypeAnswerEditor();

  fireEvent.change(screen.getByPlaceholderText("Accepted answer 1"), { target: { value: "updated answer" } });

  expect(onChange).toHaveBeenCalledWith({ correct_answers: ["updated answer"] });
});

test("adds an accepted answer entry", () => {
  const onChange = renderTypeAnswerEditor();

  fireEvent.click(screen.getByRole("button", { name: "+ Add accepted answer" }));
  expect(getLastCallArg(onChange)).toEqual({ correct_answers: ["first answer", ""] });
});