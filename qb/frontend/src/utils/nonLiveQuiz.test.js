import {
  getQuestionKey, normalizeSelectedIds, hasAnswerValue, countAnsweredQuestions,
  getSelectionLimit, buildAttemptPayload, formatReviewAnswer, getResultTotalQuestions,
} from "./nonLiveQuiz";

describe("nonLiveQuiz Utilities", () => {
  it("getQuestionKey returns correct format", () => {
    expect(getQuestionKey({ question_type: "poll", question_id: 5 })).toBe("poll:5");
  });

  it("normalizeSelectedIds handles arrays, nulls, and scalars", () => {
    expect(normalizeSelectedIds([1, 2])).toEqual([1, 2]);
    expect(normalizeSelectedIds(null)).toEqual([]);
    expect(normalizeSelectedIds("")).toEqual([]);
    expect(normalizeSelectedIds(undefined)).toEqual([]);
    expect(normalizeSelectedIds("1")).toEqual(["1"]);
  });

  it("hasAnswerValue checks validity correctly", () => {
    expect(hasAnswerValue(["A"])).toBe(true);
    expect(hasAnswerValue([])).toBe(false);
    expect(hasAnswerValue(null)).toBe(false);
    expect(hasAnswerValue(undefined)).toBe(false);
    expect(hasAnswerValue("   ")).toBe(false);
    expect(hasAnswerValue(" valid ")).toBe(true);
  });

  it("countAnsweredQuestions returns correct count", () => {
    const qs = [
      { question_type: "mcq", question_id: 1 },
      { question_type: "poll", question_id: 2 },
    ];
    const ans = { "mcq:1": ["A"], "poll:2": [] }; // Only 1 is answered
    expect(countAnsweredQuestions(qs, ans)).toBe(1);
  });

  it("getSelectionLimit handles various question types", () => {
    expect(getSelectionLimit(null)).toBe(1);
    expect(getSelectionLimit({ question_type: "poll" })).toBe(1);
    expect(getSelectionLimit({ question_type: "type_answer" })).toBe(1);
    expect(getSelectionLimit({ question_type: "multiple_choice", correct_answer_count: 3 })).toBe(3);
    expect(getSelectionLimit({ question_type: "code_analysis", correct_answer_count: "invalid" })).toBe(1);
  });

  it("buildAttemptPayload filters and formats correctly", () => {
    const qs = [
      { question_type: "mcq", question_id: 1 },
      { question_type: "poll", question_id: 2 }, // Will be skipped due to no answer
    ];
    const ans = { "mcq:1": ["A"], "poll:2": "" };
    
    const payload = buildAttemptPayload(qs, ans);
    expect(payload).toEqual([
      { question_type: "mcq", question_id: 1, answer: ["A"] }
    ]);
  });

  it("formatReviewAnswer formats arrays, nulls, and strings", () => {
    expect(formatReviewAnswer(["A", "B"])).toBe("A\nB");
    expect(formatReviewAnswer([])).toBe("No answer");
    expect(formatReviewAnswer(null)).toBe("No answer");
    expect(formatReviewAnswer("  ")).toBe("No answer");
    expect(formatReviewAnswer(" Answer Text ")).toBe("Answer Text");
  });

  it("getResultTotalQuestions cascades correctly", () => {
    expect(getResultTotalQuestions({ total_questions: 10 }, {}, [])).toBe(10);
    expect(getResultTotalQuestions({}, { questions: [1, 2] }, [])).toBe(2);
    expect(getResultTotalQuestions({}, {}, [1, 2, 3])).toBe(3);
  });
});