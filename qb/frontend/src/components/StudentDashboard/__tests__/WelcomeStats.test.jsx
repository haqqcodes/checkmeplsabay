import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { WelcomeStats } from '../WelcomeStats';

const baseProps = {
  user: { display_name: 'Alice', username: 'alice1' },
  stats: { total_attempts: 5, average_score: 72 },
  onJoin: jest.fn(),
};

beforeEach(() => jest.clearAllMocks());

test('renders welcome message with display name', () => {
  render(<WelcomeStats {...baseProps} />);
  expect(screen.getByText(/Alice/)).toBeInTheDocument();
});

test('renders stats', () => {
  render(<WelcomeStats {...baseProps} />);
  expect(screen.getByText('5')).toBeInTheDocument();
  expect(screen.getByText('72%')).toBeInTheDocument();
});

test('Join Game calls onJoin', async () => {
  render(<WelcomeStats {...baseProps} />);
  await userEvent.click(screen.getByRole('button', { name: /join game/i }));
  expect(baseProps.onJoin).toHaveBeenCalled();
});