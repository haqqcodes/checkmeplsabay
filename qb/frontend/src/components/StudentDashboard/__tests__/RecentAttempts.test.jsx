import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import userEvent from '@testing-library/user-event';
import { RecentAttempts } from '../RecentAttempts';

const mockAttempts = [
  { attempt_id: 1, quiz_id: 1, quiz_title: 'title', quiz_description: 'description',
    host_username: 'teacher1', score: 80, attempted_at: '2025-01-01T00:00:00Z',
    rating: 4, attempt_type: 'non_live' },
];

const baseProps = { attempts: mockAttempts, onSeeAll: jest.fn(), onVote: jest.fn() };

beforeEach(() => jest.clearAllMocks());

const renderIt = (props = {}) => render(
  <MemoryRouter><RecentAttempts {...baseProps} {...props} /></MemoryRouter>
);

test('renders attempt title', () => {
  renderIt();
  expect(screen.getByText('title')).toBeInTheDocument();
});

test('shows empty message when no attempts', () => {
  renderIt({ attempts: [] });
  expect(screen.getByText(/no quizzes attempted yet/i)).toBeInTheDocument();
});

test('See all button calls onSeeAll', async () => {
  renderIt();
  await userEvent.click(screen.getByRole('button', { name: /see all/i }));
  expect(baseProps.onSeeAll).toHaveBeenCalled();
});