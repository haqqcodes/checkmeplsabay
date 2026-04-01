import { render, screen, waitFor, fireEvent, act } from "@testing-library/react";
import StudentDashboardPage from "../StudentDashboardPage";
import { MemoryRouter } from "react-router-dom";
import httpClient from "../../api/httpClient";
import { useStudentDashboard } from "../../hooks/useStudentDashboard";

const mockNavigate = jest.fn();
jest.mock("react-router-dom", () => ({ 
  ...jest.requireActual("react-router-dom"), 
  useNavigate: () => mockNavigate 
}));

jest.mock("../../api/httpClient", () => ({
  __esModule: true, 
  default: { get: jest.fn(), post: jest.fn() },
  getStoredToken: jest.fn(), 
  clearStoredTokens: jest.fn()
}));

jest.mock("../../components/StudentDashboard/QuizCard", () => ({ 
  QuizCard: ({ onVote, quizId, title }) => (
    <div data-testid={`quiz-card-${quizId}`}>
      {title}
      <button data-testid={`vote-${quizId}`} onClick={() => onVote(quizId, 'upvote')}>Vote</button>
    </div>
  )
}));

jest.mock("../../hooks/useStudentDashboard", () => ({ 
  useStudentDashboard: jest.fn() 
}));

describe("StudentDashboardPage", () => {
  let mockOpenAllAttemptsModal, mockHandleVote;

  beforeEach(() => {
    jest.clearAllMocks();
    mockOpenAllAttemptsModal = jest.fn().mockResolvedValue({});
    mockHandleVote = jest.fn();
    
    httpClient.get.mockResolvedValue({ data: { display_name: "John" } });

    useStudentDashboard.mockReturnValue({
      stats: { total_attempts: 5, average_score: 80 }, 
      attempts: [{ attempt_id: 1, quiz_id: 1, quiz_title: "Attempt 1" }],
      allAttempts: [{ attempt_id: 1, quiz_id: 1, quiz_title: "Attempt 1" }],
      quizzes: [{ id: 1, title: "Rec 1" }], 
      friendsQuizzes: [{ id: 2, title: "Friend 1" }], 
      paginationInfo: { total_pages: 2 },
      leaderboard: [], 
      error: "", 
      handleVote: mockHandleVote,
      openAllAttemptsModal: mockOpenAllAttemptsModal
    });
  });

  it("renders dashboard and user data", async () => {
    await act(async () => render(<MemoryRouter><StudentDashboardPage /></MemoryRouter>));
    await waitFor(() => expect(screen.getByText("John")).toBeInTheDocument());
  });

  it("handles failed user data fetch", async () => {
    httpClient.get.mockRejectedValueOnce(new Error());
    await act(async () => render(<MemoryRouter><StudentDashboardPage /></MemoryRouter>));
    await waitFor(() => expect(screen.queryByText("John")).not.toBeInTheDocument());
  });

  it("opens Recs Modal and handles pagination UI clicks", async () => {
    await act(async () => render(<MemoryRouter><StudentDashboardPage /></MemoryRouter>));
    
    const seeAllBtns = screen.getAllByText("See all");
    await act(async () => fireEvent.click(seeAllBtns[1]));
    
    await act(async () => {
      fireEvent.click(screen.getByText("Next \u00BB"));
      fireEvent.click(screen.getByText("\u00AB Previous"));
    });
    
    const closeBtns = screen.getAllByText("Close");
    await act(async () => fireEvent.click(closeBtns[closeBtns.length - 1]));
    await waitFor(() => expect(screen.queryByText("Next \u00BB")).not.toBeInTheDocument());
  });

  it("renders username fallback if display_name is missing", async () => {
    httpClient.get.mockResolvedValueOnce({ data: { username: "student_user" } });
    await act(async () => render(<MemoryRouter><StudentDashboardPage /></MemoryRouter>));
    await waitFor(() => expect(screen.getByText("student_user")).toBeInTheDocument());
  });

  it("handles non_live attempts link rendering", async () => {
    useStudentDashboard.mockReturnValue({
      stats: { total_attempts: 1, average_score: 100 }, 
      attempts: [{ attempt_id: 2, quiz_id: 2, quiz_title: "Non Live Attempt", attempt_type: "non_live" }],
      allAttempts: [],
      quizzes: [], friendsQuizzes: [], paginationInfo: { total_pages: 1 }, leaderboard: [], 
      error: "", handleVote: mockHandleVote, openAllAttemptsModal: mockOpenAllAttemptsModal
    });
    
    await act(async () => render(<MemoryRouter><StudentDashboardPage /></MemoryRouter>));
    expect(screen.getByText("Non Live Attempt")).toBeInTheDocument();
  });

  it("AllAttemptsModal updates attempt list rating on vote", async () => {
    useStudentDashboard.mockReturnValue({
      stats: { total_attempts: 1, average_score: 100 }, 
      attempts: [], 
      allAttempts: [{ attempt_id: 1, quiz_id: 10, quiz_title: "Attempt 1" }],
      quizzes: [], friendsQuizzes: [], paginationInfo: { total_pages: 1 }, leaderboard: [], error: "",
      handleVote: mockHandleVote, openAllAttemptsModal: mockOpenAllAttemptsModal
    });

    await act(async () => render(<MemoryRouter><StudentDashboardPage /></MemoryRouter>));
    
    const seeAllBtns = screen.getAllByText("See all");
    await act(async () => fireEvent.click(seeAllBtns[0]));
    
    const voteBtn = await screen.findByTestId("vote-10");
    await act(async () => fireEvent.click(voteBtn));
    
    expect(mockHandleVote).toHaveBeenCalledWith(10, 'upvote');
  });

  it("displays error messages from the hook", async () => {
    useStudentDashboard.mockReturnValue({
      stats: { total_attempts: 5, average_score: 80 }, 
      attempts: [{ attempt_id: 1, quiz_id: 1, quiz_title: "Attempt 1" }], 
      allAttempts: [],
      quizzes: [], friendsQuizzes: [], paginationInfo: { total_pages: 2 },
      leaderboard: [], error: "Fetch failed API", handleVote: mockHandleVote,
      openAllAttemptsModal: mockOpenAllAttemptsModal
    });
    
    await act(async () => render(<MemoryRouter><StudentDashboardPage /></MemoryRouter>));
    
    expect(screen.getByText("Fetch failed API")).toBeInTheDocument();
  });

  it("closes modals via overlay clicks", async () => {
    let container;
    await act(async () => {
      const res = render(<MemoryRouter><StudentDashboardPage /></MemoryRouter>);
      container = res.container;
    });
    
    const seeAllBtns = screen.getAllByText("See all");
    
    await act(async () => fireEvent.click(seeAllBtns[0]));
    await waitFor(() => expect(container.querySelector('.modal-overlay')).toBeTruthy());
    await act(async () => fireEvent.click(container.querySelector('.modal-overlay')));
    await waitFor(() => expect(container.querySelector('.modal-overlay')).toBeFalsy());

    await act(async () => fireEvent.click(seeAllBtns[1]));
    await waitFor(() => expect(container.querySelector('.modal-overlay')).toBeTruthy());
    await act(async () => fireEvent.click(container.querySelector('.modal-overlay')));
    await waitFor(() => expect(container.querySelector('.modal-overlay')).toBeFalsy());
  });
});