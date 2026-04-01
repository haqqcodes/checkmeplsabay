import { render, screen, fireEvent } from '@testing-library/react';
import CodeDragDropComponent from '../CodeDragDropComponent';

describe('CodeDragDropComponent', () => {
  const mockOnAnswer = jest.fn();
  const mockQuestion = { question_text: 'Sort', code_blocks: ['block1', 'block2', 'block3'] };

  beforeEach(() => jest.clearAllMocks());

  function renderComponent(showResults = false) {
    return render(<CodeDragDropComponent question={mockQuestion} onAnswer={mockOnAnswer} showResults={showResults} />);
  }

  it('returns null if no question is provided', () => {
    const { container } = render(<CodeDragDropComponent question={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders blocks and allows submission', () => {
    renderComponent();
    expect(screen.getByText('block1')).toBeInTheDocument();
    
    const btn = screen.getByRole('button', { name: /Submit Order/i });
    expect(btn).not.toBeDisabled();
    
    fireEvent.click(btn);
    expect(mockOnAnswer).toHaveBeenCalledWith(mockQuestion.code_blocks);
    expect(screen.getByText('Submitted')).toBeInTheDocument();
  });

  it('disables interactions if showResults is true', () => {
    renderComponent(true);
    expect(screen.getByRole('button', { name: /Submit Order/i })).toBeDisabled();
  });

  it('handles moving blocks up and down via buttons', () => {
    renderComponent();
    
    expect(screen.getByRole('button', { name: 'Move block 1 up' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Move block 3 down' })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Move block 2 up' }));
    
    let blocks = screen.getAllByText(/block[1-3]/).map(el => el.textContent);
    expect(blocks).toEqual(['block2', 'block1', 'block3']);

    fireEvent.click(screen.getByRole('button', { name: 'Move block 2 down' }));
    
    blocks = screen.getAllByText(/block[1-3]/).map(el => el.textContent);
    expect(blocks).toEqual(['block2', 'block3', 'block1']);
  });

  it('handles drag and drop interactions', () => {
    renderComponent();
    
    const dragRows = screen.getAllByText(/block[1-3]/).map(el => el.closest('.drag-block'));

    const dragOverEvent = fireEvent.dragOver(dragRows[1]);
    expect(dragOverEvent).toBe(false); // Validates preventDefault was called

    fireEvent.dragStart(dragRows[0]);
    fireEvent.drop(dragRows[2]);

    const blocksAfterDrop = screen.getAllByText(/block[1-3]/).map(el => el.textContent);
    expect(blocksAfterDrop).toEqual(['block2', 'block3', 'block1']);
  });

  it('handles invalid drag and drop gracefully (null drop)', () => {
    renderComponent();
    const dragRows = screen.getAllByText(/block[1-3]/).map(el => el.closest('.drag-block'));
    
    fireEvent.drop(dragRows[1]);
    
    const blocksAfterDrop = screen.getAllByText(/block[1-3]/).map(el => el.textContent);
    expect(blocksAfterDrop).toEqual(['block1', 'block2', 'block3']);
  });
});