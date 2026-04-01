import { render, act } from '@testing-library/react';
import CountdownTimer from '../CountdownTimer';

describe('CountdownTimer', () => {
  it('stops and calls onTimeUp exactly once', () => {
    const mockOnTimeUp = jest.fn();
    jest.useFakeTimers();
    
    render(<CountdownTimer duration={5} startTime={Date.now()} onTimeUp={mockOnTimeUp} />);
    
    act(() => {
      jest.advanceTimersByTime(6000);
    });

    expect(mockOnTimeUp).toHaveBeenCalledTimes(1);
    
    jest.useRealTimers();
  });
});