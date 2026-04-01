import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QuizCard } from '../QuizCard';

const renderCard = (props) => render(
  <MemoryRouter>
    <QuizCard {...props} />
  </MemoryRouter>
);

const baseProps = {
  title: 'Quiz name',
  description: 'Quiz description',
  creatorUsername: 'teacher1',
  linkTo: '/quiz/1',
  rating: 5,
  quizId: 1,
  onVote: () => {},
};

describe('QuizCard', () => {
  test('renders title, description and creator', () => {
    renderCard(baseProps);
    expect(screen.getByText('Quiz name')).toBeInTheDocument();
    expect(screen.getByText('Quiz description')).toBeInTheDocument();
    expect(screen.getByText('By: teacher1')).toBeInTheDocument();
  });

  test('shows score when provided', () => {
    renderCard({ ...baseProps, score: 85 });
    expect(screen.getByText('85%')).toBeInTheDocument();
  });

  test('hides score when not provided', () => {
    renderCard(baseProps);
    expect(screen.queryByText(/%/)).not.toBeInTheDocument();
  });

  test('shows attempted date when provided', () => {
    renderCard({ ...baseProps, attemptedAt: '2025-01-15T10:00:00Z' });
    expect(screen.getByText(/Attempted:/)).toBeInTheDocument();
  });

  test('hides attempted date when not provided', () => {
    renderCard(baseProps);
    expect(screen.queryByText(/Attempted:/)).not.toBeInTheDocument();
  });
});