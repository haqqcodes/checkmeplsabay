import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import userEvent from '@testing-library/user-event';
import { RecommendedQuizzes } from '../RecommendedQuizzes';

const quizzes = [
  { id: 1, title: 'quiz 1', description: 'Desc', creator_username: 'teacher', rating: 3 },
  { id: 2, title: 'quiz 2', description: 'Desc', creator_username: 'teacher', rating: 3 },
];

const renderIt = (props = {}) => render(
  <MemoryRouter>
    <RecommendedQuizzes quizzes={quizzes} onSeeAll={jest.fn()} onVote={jest.fn()} {...props} />
  </MemoryRouter>
);

test('renders quiz titles', () => {
  renderIt();
  expect(screen.getByText('quiz 1')).toBeInTheDocument();
  expect(screen.getByText('quiz 2')).toBeInTheDocument();
});

test('shows empty message when no quizzes', () => {
  renderIt({ quizzes: [] });
  expect(screen.getByText(/no recommended quizzes/i)).toBeInTheDocument();
});

test('caps display at 3', () => {
  const manyQuizzes = Array.from({ length: 5 }, (_, i) => ({
    id: i + 1, title: `quiz ${i + 1}`, description: 'desc', creator_username: 'teacher', rating: 3,
  }));
  renderIt({ quizzes: manyQuizzes });
  expect(screen.queryByText('quiz 4')).not.toBeInTheDocument();
});

test('See all calls onSeeAll', async () => {
  const onSeeAll = jest.fn();
  renderIt({ onSeeAll });
  await userEvent.click(screen.getByRole('button', { name: /see all/i }));
  expect(onSeeAll).toHaveBeenCalled();
});