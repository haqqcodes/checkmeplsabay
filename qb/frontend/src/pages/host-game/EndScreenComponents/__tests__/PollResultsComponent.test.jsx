import { render, screen } from '@testing-library/react';
import PollResultsComponent from '../PollResultsComponent';

describe('PollResultsComponent', () => {
  const mockAnswers = [{ id: 1, answer_text: 'Option A' }, { id: 2, answer_text: 'Option B' }];

  it('calculates counts and percentages correctly', () => {
    render(<PollResultsComponent answers={mockAnswers} breakdown={{ '1': 3, '2': 1 }} />);
    expect(screen.getByText('75% (3)')).toBeInTheDocument(); // 3/4 = 75%
    expect(screen.getByText('25% (1)')).toBeInTheDocument(); // 1/4 = 25%
  });
});