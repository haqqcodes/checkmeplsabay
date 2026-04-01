import { fireEvent, render, screen } from "@testing-library/react";
import QuizMetaForm from "./QuizMetaForm";

function renderQuizMetaForm(extraQuiz = {}) {
  const onFieldChange = jest.fn();
  const onToggleTag = jest.fn();
  const quiz = {
    title: "Initial title",
    description: "Initial description",
    time_limit_per_question: 20,
    is_public: true,
    tags: ["algorithms"],
    ...extraQuiz,
  };
  render(<QuizMetaForm quiz={quiz} onFieldChange={onFieldChange} onToggleTag={onToggleTag} />);
  return { onFieldChange, onToggleTag };
}

test("updates title and description fields", () => {
  const { onFieldChange } = renderQuizMetaForm();

  fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Updated title" } });
  fireEvent.change(screen.getByLabelText("Description"), { target: { value: "Updated description" } });

  expect(onFieldChange).toHaveBeenCalledWith("title", "Updated title");
  expect(onFieldChange).toHaveBeenCalledWith("description", "Updated description");
});

test("updates settings fields", () => {
  const { onFieldChange } = renderQuizMetaForm();

  fireEvent.change(screen.getByLabelText("Time limit per question (seconds)"), { target: { value: "30" } });
  fireEvent.change(screen.getByLabelText("Public?"), { target: { value: "no" } });

  expect(onFieldChange).toHaveBeenCalledWith("time_limit_per_question", 30);
  expect(onFieldChange).toHaveBeenCalledWith("is_public", false);
});

test("toggles tags and shows selected tags text", () => {
  const { onToggleTag } = renderQuizMetaForm({ tags: ["algorithms", "graphs"] });

  expect(screen.getByText("Selected: algorithms, graphs")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "python" }));
  expect(onToggleTag).toHaveBeenCalledWith("python");
});