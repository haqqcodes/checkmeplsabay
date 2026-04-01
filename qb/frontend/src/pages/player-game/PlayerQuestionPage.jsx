import MCQComponent from "./QuestionComponents/MCQComponent";
import TextQuestionComponent from "./QuestionComponents/TextQComponent";
import CodeDragDropComponent from "./QuestionComponents/CodeDragDropComponent";
import "./PlayerQuestionPage.css";

export default function PlayerQuestionPage({ question, onAnswer, showResults, duration, startTime }) {
  if (!question) return null;

  const renderQuestion = () => {
    if (question.question_type === "multiple_choice" || question.question_type === "poll") {
      return (
        <MCQComponent
          question={question}
          onAnswer={onAnswer}
          showResults={showResults}
          duration={duration}
          startTime={startTime}
        />
      );
    }

    if (question.question_type === "type_answer") {
      return (
        <TextQuestionComponent
          question={question}
          onAnswer={onAnswer}
          showResults={showResults}
          duration={duration}
          startTime={startTime}
        />
      );
    }

    if (question.question_type === "code_drag_drop") {
      return (
        <CodeDragDropComponent
          question={question}
          onAnswer={onAnswer}
          showResults={showResults}
        />
      );
    }

    if (question.question_type === "code_analysis") {
      return (
          <MCQComponent
            question={question}
            onAnswer={onAnswer}
            showResults={showResults}
            duration={duration}
            startTime={startTime}
          />
      );
    }

    return <p style={{ color: "#f0ede6" }}>Unknown question type: {question.question_type}</p>;
  };

  return <div>{renderQuestion()}</div>;
}