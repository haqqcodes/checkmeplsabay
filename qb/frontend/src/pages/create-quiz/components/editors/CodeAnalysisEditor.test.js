import { fireEvent, render, screen } from "@testing-library/react";
import CodeAnalysisEditor from "./CodeAnalysisEditor";
import { getCodeQuestionPrompt, getCodeTemplate } from "../../constants";

function getLastCallArg(mockFn) {
  return mockFn.mock.calls[mockFn.mock.calls.length - 1][0];
}

function createQuestion(overrides = {}) {
  return {
    language: "python",
    analysis_type: "output",
    code_snippet: "",
    answers: [
      { answer_text: "A", is_correct: true, order: 1 },
      { answer_text: "B", is_correct: false, order: 2 },
    ],
    ...overrides,
  };
}

test("updates language and fills template when snippet is empty", () => {
  const onChange = jest.fn();
  render(<CodeAnalysisEditor question={createQuestion({ code_snippet: "" })} onChange={onChange} />);

  fireEvent.change(screen.getAllByRole("combobox")[0], { target: { value: "java" } });
  expect(onChange).toHaveBeenCalledWith({
    language: "java",
    code_snippet: getCodeTemplate("java"),
  });
});

test("updates analysis type and question prompt", () => {
  const onChange = jest.fn();
  render(<CodeAnalysisEditor question={createQuestion()} onChange={onChange} />);

  fireEvent.change(screen.getAllByRole("combobox")[1], { target: { value: "bug" } });
  expect(onChange).toHaveBeenCalledWith({
    analysis_type: "bug",
    question_text: getCodeQuestionPrompt("bug"),
  });
});

test("resets snippet to selected language template", () => {
  const onChange = jest.fn();
  render(<CodeAnalysisEditor question={createQuestion({ language: "python", code_snippet: "custom()" })} onChange={onChange} />);

  fireEvent.click(screen.getByRole("button", { name: "Reset code template" }));
  expect(onChange).toHaveBeenCalledWith({ code_snippet: getCodeTemplate("python") });
});