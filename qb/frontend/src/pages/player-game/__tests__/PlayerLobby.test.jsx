import { render, screen, fireEvent } from '@testing-library/react';
import { useLocation, useNavigate } from 'react-router-dom';
import PlayerLobby from '../PlayerLobby';
import usePlayerLobby from '../hooks/usePlayerLobby';

jest.mock('react-router-dom', () => ({
  useNavigate: jest.fn(),
  useLocation: jest.fn()
}));

jest.mock('../hooks/usePlayerLobby', () => ({
  __esModule: true,
  default: jest.fn()
}));

describe('PlayerLobby', () => {
  const mockNavigate = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    useNavigate.mockReturnValue(mockNavigate);
    sessionStorage.clear();
  });

  it('navigates home when leaving lobby', () => {
    useLocation.mockReturnValue({ state: { pin: '123', name: 'H' } });
    usePlayerLobby.mockReturnValue({ players: [] });

    render(<PlayerLobby />);
    const btn = screen.getByRole('button', { name: /Leave Lobby/i });
    fireEvent.click(btn);
    
    expect(mockNavigate).toHaveBeenCalledWith('/');
    expect(sessionStorage.getItem('wsUrl')).toBeNull();
  });

  it('renders 1 player and notification', () => {
    useLocation.mockReturnValue({ state: null });
    sessionStorage.setItem('wsUrl', '/ws');
    sessionStorage.setItem('pin', '123');
    usePlayerLobby.mockReturnValue({ players: [{ id: 1 }], joinNotification: "Player 1 joined!" });

    render(<PlayerLobby />);
    expect(screen.getByText(/1 player in lobby/i)).toBeInTheDocument();
    expect(screen.getByText('🎉 Player 1 joined!')).toBeInTheDocument();
  });

  it('renders multiple players', () => {
    useLocation.mockReturnValue({ state: null });
    usePlayerLobby.mockReturnValue({ players: [{ id: 1 }, { id: 2 }] });

    render(<PlayerLobby />);
    expect(screen.getByText(/2 players in lobby/i)).toBeInTheDocument();
  });
});