import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { VoteButtons } from '../VoteButtons';

describe('VoteButtons', () => {
  const mockQuiz = { id: 42, rating: 7 };

  test('displays the current rating on the upvote button', () => {
    render(<VoteButtons quiz={mockQuiz} onVote={() => {}} />);
    expect(screen.getByRole('button', { name: /7/i })).toBeInTheDocument();
  });

  test('upvotes when upvote clicked', async () => {
    const mockOnVote = jest.fn();
    
    render(<VoteButtons quiz={mockQuiz} onVote={mockOnVote} />);
    
    const upvoteBtn = screen.getByRole('button', { name: /7/i });
    await userEvent.click(upvoteBtn);
    
    expect(mockOnVote).toHaveBeenCalledWith(42, 'upvote');
  });

  test('downvotes when downvote clicked', async () => {
    const mockOnVote = jest.fn();
    render(<VoteButtons quiz={mockQuiz} onVote={mockOnVote} />);
    
    const buttons = screen.getAllByRole('button');
    const downvoteBtn = buttons[1];
    await userEvent.click(downvoteBtn);
    
    expect(mockOnVote).toHaveBeenCalledWith(42, 'downvote');
  });
});