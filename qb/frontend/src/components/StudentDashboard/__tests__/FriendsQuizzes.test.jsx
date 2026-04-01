import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { FriendsQuizzes } from '../FriendsQuizzes';

const quizzes = [
  { id: 1, title: 'quiz 1', description: 'desc', creator_username: 'teacher', rating: 5 },
  { id: 2, title: 'quiz 2', description: 'desc', creator_username: 'teacher', rating: 3 },
];

const renderIt = (props = {}) => render(
  <MemoryRouter>
    <FriendsQuizzes quizzes={quizzes} onVote={jest.fn()} {...props} />
  </MemoryRouter>
);

test('renders quiz titles', () => {
  renderIt();
  expect(screen.getByText('quiz 1')).toBeInTheDocument();
  expect(screen.getByText('quiz 2')).toBeInTheDocument();
});

test('shows empty message when no quizzes', () => {
  renderIt({ quizzes: [] });
  expect(screen.getByText(/friends haven't attempted/i)).toBeInTheDocument();
});