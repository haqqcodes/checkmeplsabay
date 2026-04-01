import { render, screen, fireEvent } from '@testing-library/react';
import GameControl from '../GameControl';
import useGameControl from '../hooks/useGameControl';

jest.mock('react-router-dom', () => ({ useParams: () => ({ pin: '12345' }) }));
jest.mock('../hooks/useGameControl', () => ({
  __esModule: true,
  default: jest.fn()
}));

jest.mock('../../player-game/QuestionComponents/CountdownTimer', () => ({ onTimeUp }) => (
  <div data-testid="timer"><button onClick={onTimeUp}>TimeUp</button></div>
));
jest.mock('../EndScreenComponents/LeaderboardComponent', () => () => <div data-testid="leaderboard" />);
jest.mock('../EndScreenComponents/PollResultsComponent', () => () => <div data-testid="poll-results" />);

describe('GameControl', () => {
  const mockSendEvent = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  function setupTest(state) {
    useGameControl.mockReturnValue({ 
      question: null,
      questionIndex: 0,
      totalQuestions: 5,
      answeredCount: 0,
      totalPlayers: 0,
      gamePhase: 'waiting',
      duration: null,
      startTime: null,
      leaderboard: [],
      breakdown: {},
      questionType: null,
      answers: [],
      shouldAutoEnd: false,
      sendEvent: mockSendEvent,
      ...state
    });
    render(<GameControl />);
  }

  it('renders waiting phase', () => {
    setupTest({ gamePhase: 'waiting' });
    expect(screen.getByText('Ready when you are')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Start First Question'));
    expect(mockSendEvent).toHaveBeenCalledWith('next_question');
  });

  it('renders question_active phase with answers', () => {
    setupTest({ 
      gamePhase: 'question_active', 
      totalPlayers: 4,
      answeredCount: 2,
      questionIndex: 1,
      question: { 
        question_type: 'multiple_choice',
        question_text: 'What is 2+2?',
        answers: [{ id: 1, answer_text: '4' }]
      }
    });
    expect(screen.getByText('MULTIPLE CHOICE')).toBeInTheDocument();
    expect(screen.getByText('What is 2+2?')).toBeInTheDocument();
    expect(screen.getByText('A')).toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();
    expect(screen.getByText('2 of 4 answered')).toBeInTheDocument();
    expect(screen.getByText('50%')).toBeInTheDocument(); // 2/4 * 100
    
    fireEvent.click(screen.getByRole('button', { name: 'End Question' }));
    expect(mockSendEvent).toHaveBeenCalledWith('end_question');

    // Test timer callback
    fireEvent.click(screen.getByText('TimeUp'));
    expect(mockSendEvent).toHaveBeenCalledWith('end_question');
  });

  it('renders question_active phase with code_analysis type', () => {
    setupTest({ 
      gamePhase: 'question_active', 
      question: { 
        question_type: 'code_analysis',
        question_text: 'Find bug',
        language: 'python',
        analysis_type: 'bug',
        code_snippet: 'print("hello")'
      }
    });
    expect(screen.getByText('python')).toBeInTheDocument();
    expect(screen.getByText('bug')).toBeInTheDocument();
    expect(screen.getByText('print("hello")')).toBeInTheDocument();
  });

  it('renders question_ended phase for poll', () => {
    setupTest({ gamePhase: 'question_ended', questionType: 'poll' });
    expect(screen.getByTestId('poll-results')).toBeInTheDocument();
  });

  it('renders question_ended phase for non-poll and handles actions', () => {
    setupTest({ gamePhase: 'question_ended', questionType: 'mcq' });
    expect(screen.getByTestId('leaderboard')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Next Question'));
    expect(mockSendEvent).toHaveBeenCalledWith('next_question');

    const endButtons = screen.getAllByRole('button', { name: 'End Game' });
    fireEvent.click(endButtons[1]); // The button inside gc-ended-actions
    expect(mockSendEvent).toHaveBeenCalledWith('end_game');
  });

  it('handles topbar End Game click', () => {
    setupTest({ gamePhase: 'waiting' });
    const topbarEndBtn = screen.getAllByRole('button', { name: 'End Game' })[0];
    fireEvent.click(topbarEndBtn);
    expect(mockSendEvent).toHaveBeenCalledWith('end_game');
  });
});