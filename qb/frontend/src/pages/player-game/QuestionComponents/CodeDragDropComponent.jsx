import { useState } from "react";
import "../PlayerQuestionPage.css";

function reorderBlocks(blocks, fromIndex, toIndex) {
  if (fromIndex === null || toIndex === null || fromIndex === toIndex) return blocks;
  if (fromIndex < 0 || toIndex < 0 || fromIndex >= blocks.length || toIndex >= blocks.length) {
    return blocks;
  }

  const next = [...blocks];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

function BlockMoveActions({ index, total, disabled, onMove }) {
  return (
    <div className="drag-block-actions">
      <button
        type="button"
        className="player-btn-secondary drag-move-btn"
        aria-label={`Move block ${index + 1} up`}
        onClick={() => onMove(index, -1)}
        disabled={disabled || index === 0}
      >
        Up
      </button>
      <button
        type="button"
        className="player-btn-secondary drag-move-btn"
        aria-label={`Move block ${index + 1} down`}
        onClick={() => onMove(index, 1)}
        disabled={disabled || index === total - 1}
      >
        Down
      </button>
    </div>
  );
}

function DragBlockRow({ block, index, total, disabled, onDragStart, onDrop, onMove }) {
  return (
    <div
      key={`${index}-${block}`}
      draggable={!disabled}
      onDragStart={() => onDragStart(index)}
      onDragOver={(e) => e.preventDefault()}
      onDrop={() => onDrop(index)}
      className="drag-block"
    >
      <div className="drag-block-main">
        <span className="drag-block-index">{index + 1}</span>
        <pre className="drag-block-text">{block || " "}</pre>
      </div>
      <BlockMoveActions index={index} total={total} disabled={disabled} onMove={onMove} />
    </div>
  );
}

function DragBlocksList({ blocks, disabled, onDragStart, onDrop, onMove }) {
  return (
    <div className="drag-blocks">
      {blocks.map((block, index) => (
        <DragBlockRow
          key={`${index}-${block}`}
          block={block}
          index={index}
          total={blocks.length}
          disabled={disabled}
          onDragStart={onDragStart}
          onDrop={onDrop}
          onMove={onMove}
        />
      ))}
    </div>
  );
}

function SubmitOrderButton({ blocks, submitted, showResults, onSubmit }) {
  return (
    <div className="mcq-submit-wrapper">
      <button
        className="player-btn"
        onClick={onSubmit}
        disabled={!blocks.length || submitted || showResults}
      >
        {submitted ? "Submitted" : "Submit Order"}
      </button>
    </div>
  );
}

function CodeDragDropCard(props) {
  const { question, blocks, disabled, submitted, showResults, onDragStart, onDrop, onMove, onSubmit } = props;
  return (
    <div className="player-card">
      <h2 className="player-title">{question.question_text}</h2>
      <p className="player-muted">Drag items to build the correct order.</p>
      <DragBlocksList
        blocks={blocks}
        disabled={disabled}
        onDragStart={onDragStart}
        onDrop={onDrop}
        onMove={onMove}
      />
      <SubmitOrderButton
        blocks={blocks}
        submitted={submitted}
        showResults={showResults}
        onSubmit={onSubmit}
      />
    </div>
  );
}

export default function CodeDragDropComponent({ question, onAnswer, showResults }) {
  const [blocks, setBlocks] = useState(() => [...(question?.code_blocks || [])]);
  const [dragIndex, setDragIndex] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const disabled = submitted || showResults;
  const moveBlock = (fromIndex, toIndex) => setBlocks((prev) => reorderBlocks(prev, fromIndex, toIndex));
  const moveBlockByOffset = (fromIndex, direction) => moveBlock(fromIndex, fromIndex + direction);
  const handleDrop = (toIndex) => moveBlock(dragIndex, toIndex);
  const handleSubmit = () => {
    if (disabled || !blocks.length) return;
    setSubmitted(true);
    onAnswer(blocks);
  };
  if (!question) return null;
  return (
    <div className="player-page">
      <CodeDragDropCard
        question={question}
        blocks={blocks}
        disabled={disabled}
        submitted={submitted}
        showResults={showResults}
        onDragStart={setDragIndex}
        onDrop={handleDrop}
        onMove={moveBlockByOffset}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
