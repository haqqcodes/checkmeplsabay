import { render, screen, fireEvent } from '@testing-library/react';
import useHostLobby from '../hooks/useHostLobby';
import HostLobby from '../HostLobby';
import { useParams } from 'react-router-dom';

jest.mock('../hooks/useHostLobby', () => jest.fn());
jest.mock('react-router-dom', () => ({ 
  useNavigate: jest.fn(),
  useParams: jest.fn()
}));
jest.mock('../../../context/GameSocketContext', () => ({ useGameSocketContext: () => ({ wsRef: { current: {} } }) }));

describe('HostLobby', () => {
  const mockHandleStart = jest.fn();
  const mockHandleCancel = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    useParams.mockReturnValue({ pin: '482910' });
  });

  function setupTest(lobbyState) {
    useHostLobby.mockReturnValue({ 
      players: [], 
      starting: false, 
      handleStart: mockHandleStart, 
      handleCancel: mockHandleCancel, 
      ...lobbyState 
    });
    render(<HostLobby />);
  }

  it('renders empty state correctly', () => {
    setupTest({ players: [] });
    expect(screen.getByText('Waiting for players to join...')).toBeInTheDocument();
    expect(screen.getByText('0')).toBeInTheDocument();
    expect(screen.getByText('players joined')).toBeInTheDocument();
    expect(screen.getByText('You need at least 1 player to start')).toBeInTheDocument();
    
    const startBtn = screen.getByRole('button', { name: 'Start Game' });
    expect(startBtn).toBeDisabled();
  });

  it('renders single player correctly', () => {
    setupTest({ players: [{ id: 1, display_name: 'Hanad' }] });
    expect(screen.getByText('Hanad')).toBeInTheDocument();
    expect(screen.getByText('1')).toBeInTheDocument();
    expect(screen.getByText('player joined')).toBeInTheDocument(); // Singular text check
    expect(screen.getByText('H')).toBeInTheDocument(); // Avatar letter fallback
    
    const startBtn = screen.getByRole('button', { name: 'Start Game' });
    expect(startBtn).not.toBeDisabled();
  });

  it('renders starting state correctly', () => {
    setupTest({ players: [{ id: 1, display_name: 'Hanad' }], starting: true });
    const startBtn = screen.getByRole('button', { name: 'Starting...' });
    expect(startBtn).toBeDisabled();
  });

  it('calls start and cancel handlers on button clicks', () => {
    setupTest({ players: [{ id: 1, display_name: 'Hanad' }] });
    
    fireEvent.click(screen.getByRole('button', { name: 'Start Game' }));
    expect(mockHandleStart).toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel Game' }));
    expect(mockHandleCancel).toHaveBeenCalled();
  });
});