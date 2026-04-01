import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { RecsModal } from '../RecsModal';

describe('RecsModal', () => {
  const mockQuizzes = [{ id: 1, title: 'React Basics', rating: 4 }];
  const mockOnClose = jest.fn();
  const mockOnVote = jest.fn();
  const mockOnPageChange = jest.fn();

  function render_helper(props = {}) {
    return render(
      <MemoryRouter>
        <RecsModal quizzes={mockQuizzes} onClose={mockOnClose} onVote={mockOnVote} currentPage={2} onPageChange={mockOnPageChange} paginationInfo={{ total_pages: 3 }} {...props} />
      </MemoryRouter>
    );
  }

  beforeEach(() => jest.clearAllMocks());

  test('Clicking Previous triggers state updater function correctly', () => {
    render_helper();
    fireEvent.click(screen.getByRole('button', { name: /Previous/i }));
    
    const updater = mockOnPageChange.mock.calls[0][0];
    expect(updater(2)).toBe(1); 
    expect(updater(1)).toBe(1);
  });

  test('Clicking Next triggers state updater function correctly', () => {
    render_helper();
    fireEvent.click(screen.getByRole('button', { name: /Next/i }));
    
    const updater = mockOnPageChange.mock.calls[0][0];
    expect(updater(2)).toBe(3); 
    expect(updater(3)).toBe(3); 
  });

  test('Overlay click closes modal', () => {
    const { container } = render_helper();
    fireEvent.click(container.firstChild);
    expect(mockOnClose).toHaveBeenCalled();
  });
});