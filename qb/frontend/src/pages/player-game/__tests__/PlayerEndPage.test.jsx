import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { useNavigate, useLocation, useParams } from 'react-router-dom';
import httpClient from '../../../api/httpClient';
import PlayerEndPage from '../PlayerEndPage';

jest.mock('react-router-dom', () => ({
  useNavigate: jest.fn(), useLocation: jest.fn(), useParams: jest.fn()
}));
jest.mock('../../../api/httpClient', () => ({
  __esModule: true,
  default: { get: jest.fn() }
}));

describe('PlayerEndPage', () => {
  const mockNavigate = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    useNavigate.mockReturnValue(mockNavigate);
    useParams.mockReturnValue({ pin: '123' });
    useLocation.mockReturnValue({ state: {} });
    // Default mock to prevent .then() crashes on components that check on mount
    httpClient.get.mockResolvedValue({ data: {} }); 
  });

  it('renders nothing initially if no pin or quizId', () => {
    useParams.mockReturnValue({});
    render(<PlayerEndPage />);
    expect(httpClient.get).not.toHaveBeenCalled();
  });

  it('renders state properties directly if available', () => {
    useLocation.mockReturnValue({ state: { rank: 1, score: 100, total: 5, quizId: 10 } });
    render(<PlayerEndPage />);
    expect(screen.getByText('#1')).toBeInTheDocument();
    expect(screen.getByText('100 pts · 1 of 5')).toBeInTheDocument();
    expect(screen.getByText('View Session Leaderboard')).toBeInTheDocument();
  });

  it('fetches quizId from game.quiz.id if missing in state', async () => {
    httpClient.get.mockResolvedValueOnce({ data: { game: { quiz: { id: 99 } } } });
    render(<PlayerEndPage />);
    await waitFor(() => expect(screen.getByRole('button', { name: /Leaderboard/i })).toBeInTheDocument());
  });

  it('fetches quizId from game.quiz if missing in state', async () => {
    httpClient.get.mockResolvedValueOnce({ data: { game: { quiz: 88 } } });
    render(<PlayerEndPage />);
    await waitFor(() => expect(screen.getByRole('button', { name: /Leaderboard/i })).toBeInTheDocument());
  });

  it('fetches quizId from state.quiz_id if missing in state', async () => {
    httpClient.get.mockResolvedValueOnce({ data: { state: { quiz_id: 77 } } });
    render(<PlayerEndPage />);
    await waitFor(() => expect(screen.getByRole('button', { name: /Leaderboard/i })).toBeInTheDocument());
  });

  it('gracefully handles API rejection', async () => {
    httpClient.get.mockRejectedValueOnce(new Error('API failed'));
    render(<PlayerEndPage />);
    await waitFor(() => expect(screen.queryByRole('button', { name: /Leaderboard/i })).not.toBeInTheDocument());
  });

  it('navigates to leaderboard when View Leaderboard is clicked', () => {
    useLocation.mockReturnValue({ state: { quizId: 10 } });
    render(<PlayerEndPage />);
    fireEvent.click(screen.getByText('View Session Leaderboard'));
    expect(mockNavigate).toHaveBeenCalledWith('/games/123/leaderboard');
  });

  it('navigates home when Back to Home is clicked', () => {
    render(<PlayerEndPage />);
    fireEvent.click(screen.getByText('Back to Home'));
    expect(mockNavigate).toHaveBeenCalledWith('/');
  });
});