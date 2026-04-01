import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import userEvent from '@testing-library/user-event';
import { AttemptsModal } from '../AttemptsModal';

describe('AttemptsModal', () => {
  const mockAttempts = [
    { attempt_id: 1, quiz_id: 10, quiz_title: 'Python Basics', score_percentage: 80, upvotes: 5, user_vote: null }
  ];

  const mockOnClose = jest.fn();
  const mockOnVote = jest.fn();

  function render_helper() {
    return render(
      <MemoryRouter>
        <AttemptsModal attempts={mockAttempts} onClose={mockOnClose} onVote={mockOnVote} />
      </MemoryRouter>
    );
  }

  test('upvoting a card calls onVote with correct args', () => {
    const { container } = render_helper();
    const upvoteButtons = container.querySelectorAll('.upvote');
    fireEvent.click(upvoteButtons[0]);
    expect(mockOnVote).toHaveBeenCalledWith(10, 'upvote');
  });

  test('Close button and overlay call onClose', async () => {
    const { container } = render_helper();
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(mockOnClose).toHaveBeenCalled();

    mockOnClose.mockClear();
    await userEvent.click(container.querySelector('.modal-overlay'));
    expect(mockOnClose).toHaveBeenCalled();
  });

  test('clicking inside modal content does not close', async () => {
    const { container } = render_helper();
    await userEvent.click(container.querySelector('.modal-content'));
    expect(mockOnClose).not.toHaveBeenCalled();
  });
});