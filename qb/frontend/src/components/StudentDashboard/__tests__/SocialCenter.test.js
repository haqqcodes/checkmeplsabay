import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import SocialCenter from "../../SocialCenter";
import { MemoryRouter } from "react-router-dom";
import httpClient, { getStoredToken } from "../../../api/httpClient";

const mockNavigate = jest.fn();
jest.mock("react-router-dom", () => ({
  ...jest.requireActual("react-router-dom"),
  useNavigate: () => mockNavigate,
}));

jest.mock("../../../api/httpClient", () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn(), delete: jest.fn() },
  getStoredToken: jest.fn(),
}));

describe("SocialCenter", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("shows error if no token", async () => {
    getStoredToken.mockReturnValue(null);
    render(<MemoryRouter><SocialCenter /></MemoryRouter>);
    expect(screen.getByText("You must be logged in.")).toBeInTheDocument();
  });

  it("loads and displays friends, incoming, and outgoing requests", async () => {
    getStoredToken.mockReturnValue("token");
    httpClient.get.mockImplementation((url) => {
      if (url === "/friends/") return Promise.resolve({ data: [{ id: 1, display_name: "Friend1" }] });
      if (url === "/friends/incoming/") return Promise.resolve({ data: [{ id: 10, sender: "Req1", sender_details: { display_name: "InUser" } }] });
      if (url === "/friends/outgoing/") return Promise.resolve({ data: [{ id: 20, recipient: { display_name: "OutUser" } }] });
      return Promise.reject();
    });

    render(<MemoryRouter><SocialCenter /></MemoryRouter>);
    
    await waitFor(() => expect(screen.getByText("Friend1")).toBeInTheDocument());
    expect(screen.getByText("InUser")).toBeInTheDocument();
    expect(screen.getByText("OutUser")).toBeInTheDocument();
  });

  it("handles empty arrays and missing data safely", async () => {
    getStoredToken.mockReturnValue("token");
    httpClient.get.mockResolvedValue({ data: null }); // Force fallback to []
    render(<MemoryRouter><SocialCenter /></MemoryRouter>);
    
    await waitFor(() => expect(screen.getByText("No friends yet.")).toBeInTheDocument());
    expect(screen.getByText("No incoming requests.")).toBeInTheDocument();
    expect(screen.getByText("No outgoing requests.")).toBeInTheDocument();
  });

  it("handles loading failure", async () => {
    getStoredToken.mockReturnValue("token");
    httpClient.get.mockRejectedValue(new Error("Net Err"));
    render(<MemoryRouter><SocialCenter /></MemoryRouter>);
    await waitFor(() => expect(screen.getByText("Net Err")).toBeInTheDocument());
  });

  it("accepts an incoming request and reloads", async () => {
    getStoredToken.mockReturnValue("token");
    httpClient.get.mockResolvedValue({ data: [{ id: 10, sender: "Req1" }] });
    httpClient.post.mockResolvedValue({});
    
    render(<MemoryRouter><SocialCenter /></MemoryRouter>);
    await waitFor(() => expect(screen.getAllByText("Accept")[0]).toBeInTheDocument());
    
    fireEvent.click(screen.getAllByText("Accept")[0]);
    await waitFor(() => expect(httpClient.post).toHaveBeenCalledWith("/friends/accept/10/"));
  });

  it("rejects an incoming request and reloads", async () => {
    getStoredToken.mockReturnValue("token");
    httpClient.get.mockResolvedValue({ data: [{ id: 10, sender: "Req1" }] });
    httpClient.post.mockResolvedValue({});
    
    render(<MemoryRouter><SocialCenter /></MemoryRouter>);
    await waitFor(() => expect(screen.getAllByText("Reject")[0]).toBeInTheDocument());
    
    fireEvent.click(screen.getAllByText("Reject")[0]);
    await waitFor(() => expect(httpClient.post).toHaveBeenCalledWith("/friends/reject/10/"));
  });

  it("removes a friend and reloads", async () => {
    getStoredToken.mockReturnValue("token");
    httpClient.get.mockResolvedValue({ data: [{ id: 1, display_name: "Friend1" }] });
    httpClient.delete.mockResolvedValue({});
    
    render(<MemoryRouter><SocialCenter /></MemoryRouter>);
    await waitFor(() => expect(screen.getAllByText("Remove")[0]).toBeInTheDocument());
    
    fireEvent.click(screen.getAllByText("Remove")[0]);
    await waitFor(() => expect(httpClient.delete).toHaveBeenCalledWith("/friends/remove/1/"));
  });

  it("handles API errors during actions", async () => {
    getStoredToken.mockReturnValue("token");
    httpClient.get.mockResolvedValue({ data: [{ id: 1 }] });
    httpClient.delete.mockRejectedValue({ message: "Action Failed" });
    
    render(<MemoryRouter><SocialCenter /></MemoryRouter>);
    await waitFor(() => fireEvent.click(screen.getAllByText("Remove")[0]));
    await waitFor(() => expect(screen.getByText("Action Failed")).toBeInTheDocument());
  });

  it("navigates to user profile based on role", async () => {
    getStoredToken.mockReturnValue("token");
    httpClient.get.mockResolvedValue({ data: [{ id: 1, role: "TEACHER", display_name: "T1" }] });
    
    render(<MemoryRouter><SocialCenter /></MemoryRouter>);
    await waitFor(() => expect(screen.getByText("T1")).toBeInTheDocument());
    
    fireEvent.click(screen.getByText("T1"));
    expect(mockNavigate).toHaveBeenCalledWith("/teachers/1");
  });
});