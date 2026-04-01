import { render, screen, fireEvent } from '@testing-library/react';
import { useNavigate } from 'react-router-dom';
import EndGameComponent from '../EndGameComponent';

jest.mock('react-router-dom', () => ({ useNavigate: jest.fn() }));

describe('EndGameComponent', () => {
  const mockNavigate = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    useNavigate.mockReturnValue(mockNavigate);
  });

  it('navigates to dashboard on button click', () => {
    render(<EndGameComponent />);
    fireEvent.click(screen.getByRole('button', { name: /Back to Dashboard/i }));
    expect(mockNavigate).toHaveBeenCalledWith('/dashboard');
  });
});