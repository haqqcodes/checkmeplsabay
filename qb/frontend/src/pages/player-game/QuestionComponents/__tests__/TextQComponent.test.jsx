import { render, screen, fireEvent } from '@testing-library/react';
import TextQComponent from '../TextQComponent'; 

jest.mock('../CountdownTimer', () => () => <div data-testid="mock-timer" />);

describe('TextQComponent', () => {
  const mockOnAnswer = jest.fn();
  
  beforeEach(() => jest.clearAllMocks());

  function renderTextQ(showResults = false) {
    return render(<TextQComponent question={{ question_text: "Q" }} onAnswer={mockOnAnswer} showResults={showResults} />);
  }

  it('disables submit if input is empty or just whitespace', () => {
    renderTextQ();
    const btn = screen.getByRole('button', { name: /Submit/i });
    expect(btn).toBeDisabled();
    fireEvent.change(screen.getByPlaceholderText(/Type your answer/i), { target: { value: '   ' } });
    expect(btn).toBeDisabled();
  });

  it('trims input and calls onAnswer correctly', () => {
    renderTextQ();
    fireEvent.change(screen.getByPlaceholderText(/Type your answer/i), { target: { value: ' Paris  ' } });
    const btn = screen.getByRole('button', { name: /Submit/i });
    fireEvent.click(btn);
    expect(mockOnAnswer).toHaveBeenCalledWith(['Paris']);
  });

  it('locks inputs entirely if showResults is true', () => {
    renderTextQ(true);
    expect(screen.getByPlaceholderText(/Type your answer/i)).toBeDisabled();
  });
});