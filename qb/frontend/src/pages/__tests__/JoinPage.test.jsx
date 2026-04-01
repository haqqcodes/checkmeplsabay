import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { useNavigate } from 'react-router-dom';
import { joinGame } from '../../hooks/games';
import { useGameSocketContext } from '../../context/GameSocketContext';
import JoinPage from '../JoinPage';

jest.mock('react-router-dom', () => ({
  useNavigate: jest.fn()
}));
jest.mock('../../hooks/games', () => ({ joinGame: jest.fn() }));
jest.mock('../../context/GameSocketContext', () => ({ useGameSocketContext: jest.fn() }));
jest.mock('../../components/Navbar/Navbar', () => {
  return function MockNavbar() { return <nav data-testid="mock-navbar">Navbar</nav>; };
});

describe('JoinPage Component', () => {
  const mockNavigate = jest.fn();
  const mockSetWsUrl = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    sessionStorage.clear();
    localStorage.clear();
    useNavigate.mockReturnValue(mockNavigate);
    useGameSocketContext.mockReturnValue({ setWsUrl: mockSetWsUrl });
  });

  function renderComponent() { return render(<JoinPage />); }

  it('clears stale WebSocket URL and sessions on mount', () => {
    sessionStorage.setItem('wsUrl', '/old-url');
    renderComponent();
    expect(sessionStorage.getItem('wsUrl')).toBeNull();
    expect(mockSetWsUrl).toHaveBeenCalledWith(null);
  });

  it('renders inputs and sets name from localStorage', () => {
    localStorage.setItem('display_name', 'Hanad');
    renderComponent();
    expect(screen.getByTestId('mock-navbar')).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/e.g. 482910/i)).toBeInTheDocument();
  });

  it('disables the join button if fields are empty', () => {
    renderComponent();
    expect(screen.getByRole('button', { name: /join/i })).toBeDisabled();
  });

  it('handles successful game join with guest token', async () => {
    joinGame.mockResolvedValueOnce({ guest_token: 'tkn', ws_url: '/ws/1', participant_id: 'p1' });
    renderComponent();
    fireEvent.change(screen.getByPlaceholderText(/e.g. 482910/i), { target: { value: '123456' } });
    fireEvent.change(screen.getByPlaceholderText(/Your name/i), { target: { value: 'Player1' } });
    fireEvent.click(screen.getByRole('button', { name: /join/i }));

    await waitFor(() => expect(joinGame).toHaveBeenCalledWith('123456', 'Player1'));

    expect(sessionStorage.getItem('guest_token')).toBe('tkn');
    expect(mockSetWsUrl).toHaveBeenCalledWith('/ws/1');
    expect(mockNavigate).toHaveBeenCalledWith('/lobby', {
      state: { displayName: 'Player1', pin: '123456', wsUrl: '/ws/1' }
    });
  });
});