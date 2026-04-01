import { render, screen, fireEvent } from "@testing-library/react";
import TeacherDashboardPage from "./TeacherDashboardPage";
import useTeacherDashboard from "../hooks/useTeacherDashboard";

jest.mock("../hooks/useTeacherDashboard");

jest.mock("../components/Navbar/Navbar", () => () => <div>Navbar</div>);
jest.mock("../components/Footer", () => () => <div>Footer</div>);

jest.mock("../components/TeacherDashboard/ProfileStatsSection", () => (props) => (
  <div data-testid="profile-section">{props.name}</div>
));

jest.mock("../components/TeacherDashboard/QuizzesSection", () => (props) => (
  <div data-testid="quizzes-section">
    <button onClick={props.onCreateQuiz}>Create Quiz</button>
    <button onClick={() => props.setSearch("new search")}>Set Search</button>
    <span>{props.search}</span>
  </div>
));

jest.mock("../components/TeacherDashboard/RecentActivitySection", () => () => (
  <div data-testid="recent-section">Recent Section</div>
));

jest.mock("../components/TeacherDashboard/TopPicksSection", () => (props) => (
  <div data-testid="top-picks-section">
    <button onClick={() => props.onHost(44)}>Host From Top Picks</button>
  </div>
));

jest.mock("../components/TeacherDashboard/DashboardActionsSection", () => (props) => (
  <div data-testid="actions-section">
    <button onClick={props.onRandomHost}>Random</button>
    <button onClick={props.onRefresh}>Refresh</button>
  </div>
));

jest.mock("../components/TeacherDashboard/HostQuizCard", () => (props) => (
  <div data-testid="host-card">
    <button onClick={props.onOpenHostPopup}>Open Host Popup</button>
  </div>
));

jest.mock("../components/TeacherDashboard/HostQuizPopup", () => (props) => (
  <div data-testid="host-popup">
    <button onClick={props.onClose}>Close Popup</button>
    <button onClick={() => props.setSelectedQuizId(2)}>Select Quiz</button>
    <button onClick={() => props.onHost(2)}>Host Selected</button>
    <span>selected: {String(props.selectedQuizId)}</span>
  </div>
));

describe("TeacherDashboardPage", () => {
  const mockNavigate = jest.fn();
  const mockSetSearch = jest.fn();
  const mockSetHostPopup = jest.fn();
  const mockSetSelectedQuizId = jest.fn();
  const mockLoadDashboard = jest.fn();
  const mockHandleHostQuiz = jest.fn();
  const mockHandleRandomHostQuiz = jest.fn();
  const mockRemoveQuiz = jest.fn();
  const mockCloseHostPopup = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();

    useTeacherDashboard.mockReturnValue({
      navigate: mockNavigate,
      quizzes: [{ id: 1, title: "Quiz 1" }],
      loading: false,
      busyId: null,
      error: "",
      search: "abc",
      setSearch: mockSetSearch,
      name: "Ibrahim",
      recentActivity: [],
      stats: {
        total_quizzes: 2,
        public_quizzes: 1,
        private_quizzes: 1,
      },
      filteredQuizzes: [{ id: 1, title: "Quiz 1" }],
      showHostPopup: false,
      setHostPopup: mockSetHostPopup,
      selectedQuizId: null,
      setSelectedQuizId: mockSetSelectedQuizId,
      loadDashboard: mockLoadDashboard,
      handleHostQuiz: mockHandleHostQuiz,
      handleRandomHostQuiz: mockHandleRandomHostQuiz,
      removeQuiz: mockRemoveQuiz,
      closeHostPopup: mockCloseHostPopup,
    });
  });

  test("renders all main sections", () => {
    render(<TeacherDashboardPage />);

    expect(screen.getByText("Navbar")).toBeInTheDocument();
    expect(screen.getByText("Footer")).toBeInTheDocument();
    expect(screen.getByTestId("profile-section")).toBeInTheDocument();
    expect(screen.getByTestId("quizzes-section")).toBeInTheDocument();
    expect(screen.getByTestId("recent-section")).toBeInTheDocument();
    expect(screen.getByTestId("top-picks-section")).toBeInTheDocument();
    expect(screen.getByTestId("actions-section")).toBeInTheDocument();
    expect(screen.getByTestId("host-card")).toBeInTheDocument();
  });

  test("passes create quiz action to quizzes section", () => {
    render(<TeacherDashboardPage />);

    fireEvent.click(screen.getByText("Create Quiz"));
    expect(mockNavigate).toHaveBeenCalledWith("/teacher/quizzes/create");
  });

  test("passes random and refresh actions", () => {
    render(<TeacherDashboardPage />);

    fireEvent.click(screen.getByText("Random"));
    fireEvent.click(screen.getByText("Refresh"));

    expect(mockHandleRandomHostQuiz).toHaveBeenCalled();
    expect(mockLoadDashboard).toHaveBeenCalled();
  });

  test("opens host popup through HostQuizCard", () => {
    render(<TeacherDashboardPage />);

    fireEvent.click(screen.getByText("Open Host Popup"));
    expect(mockSetHostPopup).toHaveBeenCalledWith(true);
  });

  test("does not render HostQuizPopup when showHostPopup is false", () => {
    render(<TeacherDashboardPage />);
    expect(screen.queryByTestId("host-popup")).not.toBeInTheDocument();
  });

  test("renders HostQuizPopup when showHostPopup is true", () => {
    useTeacherDashboard.mockReturnValue({
      ...useTeacherDashboard(),
      navigate: mockNavigate,
      quizzes: [{ id: 1, title: "Quiz 1" }],
      loading: false,
      busyId: null,
      error: "",
      search: "abc",
      setSearch: mockSetSearch,
      name: "Ibrahim",
      recentActivity: [],
      stats: {
        total_quizzes: 2,
        public_quizzes: 1,
        private_quizzes: 1,
      },
      filteredQuizzes: [{ id: 1, title: "Quiz 1" }],
      showHostPopup: true,
      setHostPopup: mockSetHostPopup,
      selectedQuizId: null,
      setSelectedQuizId: mockSetSelectedQuizId,
      loadDashboard: mockLoadDashboard,
      handleHostQuiz: mockHandleHostQuiz,
      handleRandomHostQuiz: mockHandleRandomHostQuiz,
      removeQuiz: mockRemoveQuiz,
      closeHostPopup: mockCloseHostPopup,
    });

    render(<TeacherDashboardPage />);
    expect(screen.getByTestId("host-popup")).toBeInTheDocument();
  });

  test("passes popup handlers through", () => {
    useTeacherDashboard.mockReturnValue({
      navigate: mockNavigate,
      quizzes: [{ id: 1, title: "Quiz 1" }],
      loading: false,
      busyId: null,
      error: "",
      search: "abc",
      setSearch: mockSetSearch,
      name: "Ibrahim",
      recentActivity: [],
      stats: {
        total_quizzes: 2,
        public_quizzes: 1,
        private_quizzes: 1,
      },
      filteredQuizzes: [{ id: 1, title: "Quiz 1" }],
      showHostPopup: true,
      setHostPopup: mockSetHostPopup,
      selectedQuizId: null,
      setSelectedQuizId: mockSetSelectedQuizId,
      loadDashboard: mockLoadDashboard,
      handleHostQuiz: mockHandleHostQuiz,
      handleRandomHostQuiz: mockHandleRandomHostQuiz,
      removeQuiz: mockRemoveQuiz,
      closeHostPopup: mockCloseHostPopup,
    });

    render(<TeacherDashboardPage />);

    fireEvent.click(screen.getByText("Close Popup"));
    fireEvent.click(screen.getByText("Select Quiz"));
    fireEvent.click(screen.getByText("Host Selected"));

    expect(mockCloseHostPopup).toHaveBeenCalled();
    expect(mockSetSelectedQuizId).toHaveBeenCalledWith(2);
    expect(mockHandleHostQuiz).toHaveBeenCalledWith(2);
  });

  test("passes search setter to quizzes section", () => {
    render(<TeacherDashboardPage />);

    fireEvent.click(screen.getByText("Set Search"));
    expect(mockSetSearch).toHaveBeenCalledWith("new search");
  });

  test("passes host handler to top picks section", () => {
    render(<TeacherDashboardPage />);

    fireEvent.click(screen.getByText("Host From Top Picks"));
    expect(mockHandleHostQuiz).toHaveBeenCalledWith(44);
  });
});