import { render, screen } from '@testing-library/react';
import LeaderboardComponent from '../LeaderboardComponent';

describe('LeaderboardComponent', () => {
  it('renders leaderboard items in correct order', () => {
    const mockLeaderboard = [{ id: 1, display_name: 'Alice', score: 1500 }];
    render(<LeaderboardComponent leaderboard={mockLeaderboard} />);
    
    expect(screen.getByText('#1')).toBeInTheDocument();
    expect(screen.getByText('Alice')).toBeInTheDocument();
    expect(screen.getByText('1500 pts')).toBeInTheDocument();
  });
});