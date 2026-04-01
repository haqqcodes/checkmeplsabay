import { render, screen, fireEvent } from '@testing-library/react';
import HostEndPage from '../HostEndPage';
import { useLocation } from 'react-router-dom';

jest.mock('react-router-dom', () => ({
  useLocation: jest.fn()
}));

jest.mock('../EndScreenComponents/LeaderboardComponent', () => () => <div data-testid="leaderboard" />);
jest.mock('../EndScreenComponents/EndGameComponent', () => () => <div data-testid="endgame" />);
jest.mock('../EndScreenComponents/PollResultsComponent', () => () => <div data-testid="poll-results" />);

describe('HostEndPage', () => {
  beforeEach(() => {
    useLocation.mockReturnValue({ state: { leaderboard: [{ score: 100 }], pin: '123' } });
  });

  it('renders correctly with default state', () => {
    useLocation.mockReturnValue({}); // Fallback for state?.leaderboard
    render(<HostEndPage />);
    expect(screen.getByTestId('leaderboard')).toBeInTheDocument();
  });

  it('navigates between slides using Prev and Next buttons', () => {
    render(<HostEndPage />);
    expect(screen.getByTestId('leaderboard')).toBeInTheDocument();
    
    const prevBtn = screen.getByRole('button', { name: '←' });
    const nextBtn = screen.getByRole('button', { name: '→' });

    expect(prevBtn).toBeDisabled();
    expect(nextBtn).not.toBeDisabled();

    fireEvent.click(nextBtn);
    
    expect(screen.getByTestId('endgame')).toBeInTheDocument();
    expect(prevBtn).not.toBeDisabled();
    expect(nextBtn).toBeDisabled();

    fireEvent.click(prevBtn);
    expect(screen.getByTestId('leaderboard')).toBeInTheDocument();
  });

  it('navigates between slides using dot navigation', () => {
    const { container } = render(<HostEndPage />);
    const dots = container.querySelectorAll('.dot');
    
    expect(dots[0]).toHaveClass('active');
    expect(screen.getByTestId('leaderboard')).toBeInTheDocument();

    fireEvent.click(dots[1]);
    expect(dots[1]).toHaveClass('active');
    expect(screen.getByTestId('endgame')).toBeInTheDocument();
  });
});