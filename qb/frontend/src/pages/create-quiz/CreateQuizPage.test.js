import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import CreateQuizPage from "./CreateQuizPage";
import { createQuiz, getQuiz, updateQuiz } from "../../api/quizzes";
import { clearStoredTokens, getStoredToken } from "../../api/httpClient";

const mockNavigate = jest.fn();
const mockParams = {};

jest.mock(
  "react-router-dom",
  () => ({
    useNavigate: () => mockNavigate,
    useParams: () => mockParams,
  }),
  { virtual: true }
);

jest.mock("../../api/quizzes", () => ({
  createQuiz: jest.fn(),
  getQuiz: jest.fn(),
  updateQuiz: jest.fn(),
}));

jest.mock("../../api/httpClient", () => ({
  getStoredToken: jest.fn(),
  clearStoredTokens: jest.fn(),
}));

jest.mock("../../components/Navbar/Navbar", () => () => <div>Navbar</div>);
jest.mock("../../components/Footer", () => () => <div>Footer</div>);

function renderCreateQuizPage() {
  return render(<CreateQuizPage />);
}

function fillRequiredMCQFields() {
  fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Algorithms Quiz" } });
  fireEvent.change(screen.getByLabelText("Question text"), { target: { value: "What is 2 + 2?" } });
  fireEvent.change(screen.getByPlaceholderText("Answer 1"), { target: { value: "4" } });
  fireEvent.change(screen.getByPlaceholderText("Answer 2"), { target: { value: "5" } });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockParams.id = undefined;
  getStoredToken.mockReturnValue("token");
  createQuiz.mockResolvedValue({ id: 123 });
  updateQuiz.mockResolvedValue({ id: 123 });
  getQuiz.mockResolvedValue({});
});

test("adds a question from question actions", async () => {
  renderCreateQuizPage();

  expect(screen.getByText("Questions (0)")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "+ Multiple Choice" }));

  await waitFor(() => {
    expect(screen.getByText("Questions (1)")).toBeInTheDocument();
  });
});

test("removes a question", async () => {
  renderCreateQuizPage();

  fireEvent.click(screen.getByRole("button", { name: "+ Multiple Choice" }));
  await screen.findByText("Questions (1)");
  fireEvent.click(screen.getByRole("button", { name: "Remove" }));

  await waitFor(() => {
    expect(screen.getByText("Questions (0)")).toBeInTheDocument();
  });
});

test("reorders questions using move controls", async () => {
  renderCreateQuizPage();

  fireEvent.click(screen.getByRole("button", { name: "+ Multiple Choice" }));
  fireEvent.click(screen.getByRole("button", { name: "+ Multiple Choice" }));
  await screen.findByText("Questions (2)");

  const questionInputs = screen.getAllByLabelText("Question text");
  fireEvent.change(questionInputs[0], { target: { value: "First question" } });
  fireEvent.change(questionInputs[1], { target: { value: "Second question" } });

  const downButtons = screen.getAllByRole("button", { name: "↓ Down" });
  fireEvent.click(downButtons[0]);

  await waitFor(() => {
    expect(screen.getAllByLabelText("Question text")[0]).toHaveValue(
      "Second question"
    );
  });
});

test("saves a new quiz and redirects to dashboard", async () => {
  renderCreateQuizPage();

  fireEvent.click(screen.getByRole("button", { name: "+ Multiple Choice" }));
  await screen.findByText("Questions (1)");
  fillRequiredMCQFields();
  fireEvent.click(screen.getAllByRole("button", { name: "Create Quiz" })[0]);

  await waitFor(() => {
    expect(createQuiz).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledWith("/dashboard");
  });
});

test("loads quiz in edit mode and saves changes", async () => {
  mockParams.id = "42";
  getQuiz.mockResolvedValue({
    id: 42,
    title: "Original title",
    description: "Original description",
    questions_payload: [
      {
        question_type: "type_answer",
        question_text: "Spell water",
        points: 100,
        correct_answers: ["water"],
        case_sensitive: false,
        allow_partial_match: false,
        max_length: 200,
      },
    ],
    tags: [],
  });
  renderCreateQuizPage();

  await screen.findByDisplayValue("Original title");
  fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Updated title" } });
  fireEvent.click(screen.getAllByRole("button", { name: "Save Changes" })[0]);

  await waitFor(() => {
    expect(updateQuiz).toHaveBeenCalledTimes(1);
    expect(updateQuiz).toHaveBeenCalledWith(
      "42",
      expect.objectContaining({ title: "Updated title" })
    );
    expect(mockNavigate).toHaveBeenCalledWith("/dashboard");
  });
});

test("creates quiz with code analysis question payload", async () => {
  renderCreateQuizPage();

  fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Code Quiz" } });
  fireEvent.click(screen.getByRole("button", { name: "+ Code Question" }));
  await screen.findByText("Questions (1)");

  fireEvent.change(screen.getByPlaceholderText("Answer 1"), { target: { value: "Line 1" } });
  fireEvent.change(screen.getByPlaceholderText("Answer 2"), { target: { value: "Line 2" } });
  
  const checkboxes = screen.queryAllByLabelText("Correct");
  if (checkboxes.length > 0) fireEvent.click(checkboxes[0]);

  fireEvent.click(screen.getAllByRole("button", { name: "Create Quiz" })[0]);

  await waitFor(() => {
    expect(createQuiz).toHaveBeenCalledTimes(1);
  });

  const payload = createQuiz.mock.calls[0][0];
  expect(payload.questions_payload[0]).toEqual(
    expect.objectContaining({
      question_type: "code_analysis",
      language: "python",
      analysis_type: "output",
    })
  );
});

test("redirects to login when token is missing", async () => {
  getStoredToken.mockReturnValue(null);
  renderCreateQuizPage();

  await waitFor(() => {
    expect(mockNavigate).toHaveBeenCalledWith("/login");
  });
});

test("shows validation message when saving without questions", async () => {
  renderCreateQuizPage();

  fireEvent.click(screen.getAllByRole("button", { name: "Create Quiz" })[0]);

  await waitFor(() => {
    expect(
      screen.getByText("At least one question is required.")
    ).toBeInTheDocument();
  });
});

test("shows load error when edit mode quiz fetch fails", async () => {
  mockParams.id = "42";
  getQuiz.mockRejectedValue({
    response: { data: { detail: "Unable to load this quiz." } },
  });
  renderCreateQuizPage();

  await waitFor(() => {
    expect(screen.getByText("Unable to load this quiz.")).toBeInTheDocument();
  });
});

test("redirects to login on unauthorized save", async () => {
  createQuiz.mockRejectedValue({ response: { status: 401 } });
  renderCreateQuizPage();

  fireEvent.click(screen.getByRole("button", { name: "+ Multiple Choice" }));
  await screen.findByText("Questions (1)");
  fillRequiredMCQFields();
  fireEvent.click(screen.getAllByRole("button", { name: "Create Quiz" })[0]);

  await waitFor(() => {
    expect(clearStoredTokens).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledWith("/login");
  });
});