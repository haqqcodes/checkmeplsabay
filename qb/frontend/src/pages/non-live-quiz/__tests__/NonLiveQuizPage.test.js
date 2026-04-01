import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import NonLiveQuizPage from "../NonLiveQuizPage";
import * as api from "../../../api/nonLiveQuizzes";

const mockNavigate = jest.fn();
const mockSearchParams = new URLSearchParams();

jest.mock("react-router-dom", () => ({
  ...jest.requireActual("react-router-dom"),
  useNavigate: () => mockNavigate,
  useParams: () => ({ id: "1" }),
  useSearchParams: () => [mockSearchParams],
}));

jest.mock("../../../api/nonLiveQuizzes", () => ({
  getPublicQuizAttemptHistory: jest.fn(),
  getPreviousPublicQuizAttemptResult: jest.fn(),
  getPublicQuizForAttempt: jest.fn(),
  submitPublicQuizAttempt: jest.fn(),
}));

const quizFixture = {
  id: 1,
  questions: [
    { question_type: "multiple_choice", question_id: 101, question_text: "Q1", correct_answer_count: 1, answers: [{ id: 11, answer_text: "Opt1" }, { id: 12, answer_text: "Opt2" }] },
    { question_type: "poll", question_id: 102, question_text: "Q2", answers: [{ id: 13, answer_text: "Opt3" }] },
    { question_type: "code_drag_drop", question_id: 103, question_text: "Q3", code_blocks: ["line1", "line2"] }
  ],
};

const resultFixture = {
  attempt_id: 901, score: 100, review: [{ question_text: "Q1", submitted_answer: ["Opt1"], correct: true }, { question_text: "Q2", submitted_answer: [], correct: false }]
};

describe("NonLiveQuizPage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSearchParams.delete("attempt_id");
    api.getPublicQuizForAttempt.mockResolvedValue(quizFixture);
    api.getPreviousPublicQuizAttemptResult.mockResolvedValue(null);
    api.submitPublicQuizAttempt.mockResolvedValue(resultFixture);
    api.getPublicQuizAttemptHistory.mockResolvedValue({ attempts: [] });
  });

  it("handles quiz load failure gracefully", async () => {
    api.getPublicQuizForAttempt.mockRejectedValue(new Error("Network Error"));
    render(<MemoryRouter><NonLiveQuizPage /></MemoryRouter>);
    await waitFor(() => expect(screen.getByText("Network Error")).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "Back to Dashboard" }));
    expect(mockNavigate).toHaveBeenCalledWith("/dashboard");
  });

  it("handles empty quiz gracefully", async () => {
    api.getPublicQuizForAttempt.mockResolvedValue({ id: 1, questions: [] });
    render(<MemoryRouter><NonLiveQuizPage /></MemoryRouter>);
    await waitFor(() => expect(screen.getByText("This quiz has no questions yet.")).toBeInTheDocument());
  });

  it("handles active quiz navigation limits and submits", async () => {
    render(<MemoryRouter><NonLiveQuizPage /></MemoryRouter>);
    await screen.findByText("Q1");

    fireEvent.click(screen.getByRole("button", { name: "Previous" }));
    expect(screen.getByText("Q1")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await screen.findByText("Q2");
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await screen.findByText("Q3");

    expect(screen.queryByRole("button", { name: "Next" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Submit Quiz" }));
    await waitFor(() => expect(api.submitPublicQuizAttempt).toHaveBeenCalled());
  });

  it("handles choice toggle limits and poll arrays", async () => {
    render(<MemoryRouter><NonLiveQuizPage /></MemoryRouter>);
    await screen.findByText("Q1");

    fireEvent.click(screen.getByRole("button", { name: "Opt1" }));
    fireEvent.click(screen.getByRole("button", { name: "Opt2" }));
    fireEvent.click(screen.getByRole("button", { name: "Opt1" }));

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await screen.findByText("Q2");
    fireEvent.click(screen.getByRole("button", { name: "Opt3" }));
  });

  it("handles code block drag drop init and offsets", async () => {
    render(<MemoryRouter><NonLiveQuizPage /></MemoryRouter>);
    await screen.findByText("Q1");
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await screen.findByText("Q3");

    fireEvent.click(screen.getByRole("button", { name: "Move block 1 down" }));
    fireEvent.click(screen.getByRole("button", { name: "Move block 2 up" }));
  });

  it("handles result review navigation limits and closing", async () => {
    mockSearchParams.set("attempt_id", "901");
    api.getPreviousPublicQuizAttemptResult.mockResolvedValue(resultFixture);
    render(<MemoryRouter><NonLiveQuizPage /></MemoryRouter>);
    
    await screen.findByText("Attempt Submitted");
    fireEvent.click(screen.getByRole("button", { name: "Review Answers" }));

    await screen.findByText("Answer Review");
    
    fireEvent.click(screen.getByRole("button", { name: "Previous" }));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    fireEvent.click(screen.getByRole("button", { name: "Back to Results" }));
    expect(screen.queryByText("Answer Review")).not.toBeInTheDocument();
  });

  it("handles history fetch failures after submission", async () => {
    api.getPublicQuizForAttempt.mockResolvedValue(quizFixture);
    api.submitPublicQuizAttempt.mockResolvedValue(resultFixture);
    api.getPublicQuizAttemptHistory.mockRejectedValue(new Error("History fail"));
    
    render(<MemoryRouter><NonLiveQuizPage /></MemoryRouter>);
    await screen.findByText("Q1");
    
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.click(screen.getByRole("button", { name: "Submit Quiz" }));
    
    await screen.findByText("Attempt Submitted");
    fireEvent.click(screen.getByRole("button", { name: "Show Attempts" }));
    await waitFor(() => expect(screen.getByText("History fail")).toBeInTheDocument());
  });

  it("shows not found state", async () => {
    api.getPublicQuizForAttempt.mockResolvedValue(null);
    render(<MemoryRouter><NonLiveQuizPage /></MemoryRouter>);
    await waitFor(() => expect(screen.getByText("Quiz not found.")).toBeInTheDocument());
  });
});