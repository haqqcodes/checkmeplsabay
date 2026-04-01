import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import SearchUsers from "./SearchUsers";
import { MemoryRouter } from "react-router-dom";
import httpClient from "../api/httpClient";

const mockNavigate = jest.fn();
jest.mock("react-router-dom", () => ({
  ...jest.requireActual("react-router-dom"),
  useNavigate: () => mockNavigate,
}));

jest.mock("../api/httpClient", () => ({
  get: jest.fn(),
}));

jest.mock("../components/Navbar/Navbar", () => () => <div>Navbar</div>);
jest.mock("../components/Footer", () => () => <div>Footer</div>);
jest.mock("../components/SocialCenter", () => () => <div>SocialCenter</div>);

describe("SearchUsers", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("fetches and displays user results based on query", async () => {
    httpClient.get.mockResolvedValue({
      data: [
        { id: 1, username: "teacher1", display_name: "Mr. T", role: "TEACHER" },
        { id: 2, username: "student1", display_name: "", role: "STUDENT" },
      ],
    });

    await act(async () => render(<MemoryRouter><SearchUsers /></MemoryRouter>));

    expect(httpClient.get).toHaveBeenCalledWith("/search/users/?");
    expect(screen.getByText("Mr. T")).toBeInTheDocument();
    expect(screen.getByText("@teacher1")).toBeInTheDocument();
    expect(screen.getByText("Teacher")).toBeInTheDocument();
    
    expect(screen.getByText("student1")).toBeInTheDocument(); // fallback to username
    expect(screen.getByText("Student")).toBeInTheDocument();

    const input = screen.getByPlaceholderText("Search users...");
    await act(async () => fireEvent.change(input, { target: { value: "john" } }));
    expect(httpClient.get).toHaveBeenCalledWith("/search/users/?q=john");
  });

  it("handles API error gracefully", async () => {
    const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    httpClient.get.mockRejectedValue(new Error("Search failed"));

    await act(async () => render(<MemoryRouter><SearchUsers /></MemoryRouter>));
    
    expect(screen.getByPlaceholderText("Search users...")).toBeInTheDocument();
    consoleSpy.mockRestore();
  });

  it("navigates to the correct profile based on role", async () => {
    httpClient.get.mockResolvedValue({
      data: [
        { id: 1, username: "teacher1", display_name: "Mr. T", role: "TEACHER" },
        { id: 2, username: "student1", display_name: "Stu", role: "STUDENT" },
      ],
    });

    await act(async () => render(<MemoryRouter><SearchUsers /></MemoryRouter>));

    const teacherCard = screen.getByText("Mr. T");
    fireEvent.click(teacherCard);
    expect(mockNavigate).toHaveBeenCalledWith("/teachers/1");

    const studentCard = screen.getByText("Stu");
    fireEvent.click(studentCard);
    expect(mockNavigate).toHaveBeenCalledWith("/students/2");
  });
});