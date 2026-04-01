import { render, screen, waitFor, fireEvent, act } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import StudentProfile from "../StudentProfile";
import httpClient, { getStoredToken } from "../../api/httpClient";

const mockNavigate = jest.fn();

jest.mock("react-router-dom", () => ({
  ...jest.requireActual("react-router-dom"),
  useNavigate: () => mockNavigate,
}));

jest.mock("../../api/httpClient", () => ({
  __esModule: true,
  default: { get: jest.fn() },
  getStoredToken: jest.fn(),
}));
jest.mock("../../components/Navbar/Navbar", () => () => <div>Navbar</div>);
jest.mock("../../components/Footer", () => () => <div>Footer</div>);

const mockStudent = {
  id: 3, display_name: "Student One", username: "student1",
  quizzes_attempted: 4, quizzes_completed: 3, average_percentage: 80,
  joined_quizzes: [{ id: 1, quiz_id: 11, title: "Quiz 1", created_at: "2026-03-27T12:00:00Z" }],
};

function renderPage(route = "/students/3") {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <Routes><Route path="/students/:id" element={<StudentProfile />} /></Routes>
    </MemoryRouter>
  );
}

describe("StudentProfile", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    global.fetch = jest.fn();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
  });

  test("renders student profile data", async () => {
    getStoredToken.mockReturnValue("fake-token");
    httpClient.get.mockResolvedValue({ data: { id: 99, role: "STUDENT" } });
    fetch.mockResolvedValueOnce({ ok: true, json: async () => mockStudent });

    renderPage();
    expect(await screen.findByText("Student One")).toBeInTheDocument();
    expect(screen.getByText("4")).toBeInTheDocument();
  });

  test("handles missing token gracefully", async () => {
    getStoredToken.mockReturnValue(null); // Line 30 coverage
    fetch.mockResolvedValueOnce({ ok: true, json: async () => mockStudent });

    renderPage();
    expect(await screen.findByText("Student One")).toBeInTheDocument();
    
    expect(screen.queryByAltText("Edit")).not.toBeInTheDocument();
    expect(screen.queryByAltText("Add")).not.toBeInTheDocument();
  });

  test("shows edit button on own profile and opens edit modal", async () => {
    getStoredToken.mockReturnValue("fake-token");
    httpClient.get.mockResolvedValue({ data: { id: 3, role: "STUDENT" } });
    fetch.mockResolvedValueOnce({ ok: true, json: async () => mockStudent });

    renderPage();
    expect(await screen.findByText("Student One")).toBeInTheDocument();
    fireEvent.click(screen.getByAltText("Edit"));
    expect(screen.getByText("Edit Profile")).toBeInTheDocument();
  });

  test("sends friend request and shows success toast", async () => {
    getStoredToken.mockReturnValue("fake-token");
    httpClient.get.mockResolvedValue({ data: { id: 99, role: "STUDENT" } });
    fetch.mockResolvedValueOnce({ ok: true, json: async () => mockStudent })
         .mockResolvedValueOnce({ ok: true, json: async () => ({}) });

    renderPage();
    expect(await screen.findByText("Student One")).toBeInTheDocument();
    fireEvent.click(screen.getByAltText("Add"));
    expect(await screen.findByText("Friend Request Sent")).toBeInTheDocument();

    act(() => { jest.advanceTimersByTime(3000); });
  });

  test("shows error toast when friend request fails", async () => {
    getStoredToken.mockReturnValue("fake-token");
    httpClient.get.mockResolvedValue({ data: { id: 99, role: "STUDENT" } });
    fetch.mockResolvedValueOnce({ ok: true, json: async () => mockStudent })
         .mockResolvedValueOnce({ ok: false, status: 400 }); // Line 149 coverage

    renderPage();
    expect(await screen.findByText("Student One")).toBeInTheDocument();
    fireEvent.click(screen.getByAltText("Add"));
    
    expect(await screen.findByText("Request already sent or failed")).toBeInTheDocument();
    
    act(() => { jest.advanceTimersByTime(3000); });
  });

  test("handles profile edit save", async () => {
    getStoredToken.mockReturnValue("fake-token");
    httpClient.get.mockResolvedValue({ data: { id: 3, role: "STUDENT" } });
    fetch.mockResolvedValueOnce({ ok: true, json: async () => mockStudent });

    renderPage();
    expect(await screen.findByText("Student One")).toBeInTheDocument();

    fireEvent.click(screen.getByAltText("Edit"));
    fireEvent.change(screen.getByDisplayValue("Student One"), { target: { value: "New Name" } });

    fetch.mockResolvedValueOnce({ ok: true, json: async () => ({ ...mockStudent, display_name: "New Name" }) });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    
    await waitFor(() => expect(screen.getByText("Profile updated")).toBeInTheDocument());
    
    act(() => { jest.advanceTimersByTime(3000); });
  });

  test("handles profile edit save failure", async () => {
    getStoredToken.mockReturnValue("fake-token");
    httpClient.get.mockResolvedValue({ data: { id: 3, role: "STUDENT" } });
    fetch.mockResolvedValueOnce({ ok: true, json: async () => mockStudent });

    renderPage();
    expect(await screen.findByText("Student One")).toBeInTheDocument();

    fireEvent.click(screen.getByAltText("Edit"));
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    fetch.mockResolvedValueOnce({ ok: false, status: 500 });
    
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(consoleSpy).toHaveBeenCalled());
    consoleSpy.mockRestore();
  });

  test("handles initial fetch failure", async () => {
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    fetch.mockRejectedValueOnce(new Error("Initial load fail"));
    renderPage();
    await waitFor(() => expect(consoleSpy).toHaveBeenCalled());
    consoleSpy.mockRestore();
  });

  test("handles cancel edit modal", async () => {
    getStoredToken.mockReturnValue("fake-token");
    httpClient.get.mockResolvedValue({ data: { id: 3, role: "STUDENT" } });
    fetch.mockResolvedValueOnce({ ok: true, json: async () => mockStudent });
    
    renderPage();
    const editBtn = await screen.findByAltText("Edit");
    fireEvent.click(editBtn);
    
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByText("Edit Profile")).not.toBeInTheDocument();
  });

  test("renders 'None completed' when student has no joined quizzes", async () => {
    getStoredToken.mockReturnValue("fake-token");
    httpClient.get.mockResolvedValue({ data: { id: 99, role: "STUDENT" } });
    
    const noQuizStudent = { ...mockStudent, joined_quizzes: [] };
    fetch.mockResolvedValueOnce({ ok: true, json: async () => noQuizStudent }); // Line 237 coverage

    renderPage();
    expect(await screen.findByText("None completed")).toBeInTheDocument();
  });

  test("navigates to quiz when Open is clicked", async () => {
    getStoredToken.mockReturnValue("fake-token");
    httpClient.get.mockResolvedValue({ data: { id: 99, role: "STUDENT" } });
    fetch.mockResolvedValueOnce({ ok: true, json: async () => mockStudent });

    renderPage();
    
    const openBtn = await screen.findByRole("button", { name: "Open" });
    fireEvent.click(openBtn); 
    
    expect(mockNavigate).toHaveBeenCalledWith("/quiz/11");
  });
});