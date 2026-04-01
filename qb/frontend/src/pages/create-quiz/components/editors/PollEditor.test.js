import { fireEvent, render, screen } from "@testing-library/react";
import PollEditor from "./PollEditor";

function getLastCallArg(mockFn) {
  return mockFn.mock.calls[mockFn.mock.calls.length - 1][0];
}

function renderPollEditor() {
  const onChange = jest.fn();
  const question = {
    answers: [
      { answer_text: "Option A", order: 1, response_count: 0 },
      { answer_text: "Option B", order: 2, response_count: 0 },
    ],
  };
  render(<PollEditor question={question} onChange={onChange} />);
  return onChange;
}

test("updates poll option text without correct toggles", () => {
  const onChange = renderPollEditor();

  expect(screen.queryByLabelText("Correct")).not.toBeInTheDocument();
  fireEvent.change(screen.getByPlaceholderText("Option 1"), { target: { value: "Updated option" } });

  expect(onChange).toHaveBeenCalledWith({
    answers: [
      { answer_text: "Updated option", order: 1, response_count: 0 },
      { answer_text: "Option B", order: 2, response_count: 0 },
    ],
  });
});

test("adds a new poll option with expected defaults", () => {
  const onChange = renderPollEditor();

  fireEvent.click(screen.getByRole("button", { name: "+ Add option" }));
  expect(getLastCallArg(onChange)).toEqual({
    answers: [
      { answer_text: "Option A", order: 1, response_count: 0 },
      { answer_text: "Option B", order: 2, response_count: 0 },
      { answer_text: "", order: 3, response_count: 0 },
    ],
  });
});