// src/pages/player-game/__tests__/PlayerGamePage.test.jsx
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import PlayerGamePage from '../PlayerGamePage';
import usePlayerGame from '../hooks/usePlayerGame';

jest.mock('../hooks/usePlayerGame', () => ({
  __esModule: true,
  default: jest.fn()
}));

jest.mock('../PlayerQuestionPage', () => () => <div data-testid="question-page" />);
jest.mock('../QuestionComponents/HostDisconnectPopUp', () => () => <div data-testid="disconnect" />);
jest.mock('../../host-game/EndScreenComponents/PollResultsComponent', () => () => <div data-testid="poll-results" />);
jest.mock('../../host-game/EndScreenComponents/LeaderboardComponent', () => () => <div data-testid="leaderboard-results" />);

describe('PlayerGamePage', () => {
  beforeEach(() => jest.clearAllMocks());

  function renderPage() {
    return render(<MemoryRouter><PlayerGamePage /></MemoryRouter>);
  }

  it('renders waiting state', () => {
    usePlayerGame.mockReturnValue({ gameStatus: 'waiting', hostDisconnected: false, players: [] });
    renderPage();
    expect(screen.getByText('Waiting for host to start...')).toBeInTheDocument();
    expect(screen.queryByTestId('disconnect')).not.toBeInTheDocument();
  });

  it('renders host disconnected popup', () => {
    usePlayerGame.mockReturnValue({ gameStatus: 'waiting', hostDisconnected: true, players: [] });
    renderPage();
    expect(screen.getByTestId('disconnect')).toBeInTheDocument();
  });

  it('renders poll results if status is question_ended and type is poll', () => {
    usePlayerGame.mockReturnValue({ gameStatus: 'question_ended', questionType: 'poll', hostDisconnected: false });
    renderPage();
    expect(screen.getByTestId('poll-results')).toBeInTheDocument();
  });

  it('renders leaderboard results if status is question_ended and type is not poll', () => {
    usePlayerGame.mockReturnValue({ gameStatus: 'question_ended', questionType: 'multiple_choice', hostDisconnected: false });
    renderPage();
    expect(screen.getByTestId('leaderboard-results')).toBeInTheDocument();
  });

  it('renders question page as default', () => {
    usePlayerGame.mockReturnValue({ gameStatus: 'question', currentQuestion: { id: 1 }, hostDisconnected: false });
    renderPage();
    expect(screen.getByTestId('question-page')).toBeInTheDocument();
  });
});