import { render, screen, fireEvent } from '@testing-library/react';
import MCQComponent from '../MCQComponent';

jest.mock('../CountdownTimer', () => () => <div data-testid="mock-timer" />);

describe('MCQComponent', () => {
  const mockOnAnswer = jest.fn();
  const mockQuestion = {
    question_type: "multiple_choice",
    correct_answer_count: 2,
    question_text: "Select two",
    answers: [{ id: 1, answer_text: "A" }, { id: 2, answer_text: "B" }]
  };

  function renderMCQ(overrides = {}, showResults = false) {
    return render(<MCQComponent question={{...mockQuestion, ...overrides}} onAnswer={mockOnAnswer} showResults={showResults} />);
  }

  it('handles selection logic correctly', () => {
    renderMCQ();
    const optA = screen.getByText('A');
    fireEvent.click(optA);
    expect(screen.getByRole('button', { name: /Submit/i })).toBeDisabled();
    
    const optB = screen.getByText('B');
    fireEvent.click(optB);
    const submitBtn = screen.getByRole('button', { name: /Submit/i });
    expect(submitBtn).not.toBeDisabled();
    
    fireEvent.click(submitBtn);
    expect(mockOnAnswer).toHaveBeenCalledWith([1, 2]);
  });

  it('locks interaction when showResults is true', () => {
    renderMCQ({}, true);
    expect(screen.getByRole('button', { name: /Submit/i })).toBeDisabled();
    const option = screen.getByText('A').closest('button');
    expect(option).toHaveStyle('cursor: not-allowed');
  });
});