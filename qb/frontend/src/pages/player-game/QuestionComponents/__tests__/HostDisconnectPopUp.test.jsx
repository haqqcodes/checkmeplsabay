import { render, screen } from '@testing-library/react';
import HostDisconnectedPopup from '../HostDisconnectPopUp'; // Adjusted import for __tests__ folder

describe('HostDisconnectedPopup Component', () => {
  it('renders the disconnect title correctly', () => {
    render(<HostDisconnectedPopup countdown={15} />);
    
    expect(screen.getByText('Host disconnected')).toBeInTheDocument();
  });

  it('renders the countdown prop accurately inside the subtitle', () => {
    render(<HostDisconnectedPopup countdown={15} />);
    
    expect(screen.getByText('Waiting for host to reconnect... 15s')).toBeInTheDocument();
  });

  it('updates the text when the countdown changes', () => {
    const { rerender } = render(<HostDisconnectedPopup countdown={10} />);
    expect(screen.getByText('Waiting for host to reconnect... 10s')).toBeInTheDocument();

    rerender(<HostDisconnectedPopup countdown={9} />);

    expect(screen.getByText('Waiting for host to reconnect... 9s')).toBeInTheDocument();
  });
});