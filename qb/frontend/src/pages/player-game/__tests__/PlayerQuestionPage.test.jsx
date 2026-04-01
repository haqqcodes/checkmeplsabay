import { render, screen } from '@testing-library/react';
import PlayerQuestionPage from '../PlayerQuestionPage';

jest.mock('../QuestionComponents/MCQComponent', () => {
  return function MockMCQ() { return <div data-testid="mcq" />; }
});
jest.mock('../QuestionComponents/TextQComponent', () => {
  return function MockTextQ() { return <div data-testid="textq" />; }
});
jest.mock('../QuestionComponents/CodeDragDropComponent', () => {
  return function MockCodeDD() { return <div data-testid="codedd" />; }
});

describe('PlayerQuestionPage', () => {
  function renderQuestion(type) {
    return render(<PlayerQuestionPage question={type ? { question_type: type } : null} />);
  }

  it('returns null when no question is provided', () => {
    const { container } = renderQuestion(null);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders MCQComponent for multiple_choice, poll, and code_analysis', () => {
    ['multiple_choice', 'poll', 'code_analysis'].forEach(type => {
      const { unmount } = renderQuestion(type);
      expect(screen.getByTestId('mcq')).toBeInTheDocument();
      unmount();
    });
  });

  it('renders TextQuestionComponent for type_answer', () => {
    renderQuestion('type_answer');
    expect(screen.getByTestId('textq')).toBeInTheDocument();
  });

  it('renders CodeDragDropComponent for code_drag_drop', () => {
    renderQuestion('code_drag_drop');
    expect(screen.getByTestId('codedd')).toBeInTheDocument();
  });

  it('renders fallback for unknown question types', () => {
    renderQuestion('magic_type');
    expect(screen.getByText('Unknown question type: magic_type')).toBeInTheDocument();
  });
});