export const TAG_OPTIONS = [
    "python",
    "java",
    "algorithms",
    "data-structures",
    "recursion",
    "sorting",
    "searching",
    "graphs",
    "trees",
    "oop",
    "debugging",
    "syntax",
    "output-tracing",
    "complexity",
    "logic",
    "boolean",
    "networks",
    "internet",
    "protocols",
];

const PYTHON_TEMPLATE = `def foo(x):
    return x * 2 + 1

print(foo(3))`;

const JAVA_TEMPLATE = `public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, world!");
    }
}`;

const CODE_PROMPTS = {
  output: "What is the output of this code?",
  bug: "Find what line the bug/error is in?",
  complexity: "What is the time complexity of this code?",
};

export const QUESTION_TYPE_LABELS = {
  multiple_choice: "Multiple Choice",
  poll: "Poll",
  type_answer: "Type Answer",
  code_analysis: "Code Analysis",
  code_drag_drop: "Order Drag & Drop",
};

export const ADD_QUESTION_ACTIONS = [
  { type: "multiple_choice", label: "+ Multiple Choice" },
  { type: "code_analysis", label: "+ Code Question" },
  { type: "poll", label: "+ Poll" },
  { type: "type_answer", label: "+ Type Answer" },
  { type: "code_drag_drop", label: "+ Order Drag & Drop" },
];

export function getCodeTemplate(language) {
  return language === "java" ? JAVA_TEMPLATE : PYTHON_TEMPLATE;
}

export function getCodeQuestionPrompt(analysisType) {
  return CODE_PROMPTS[analysisType] || CODE_PROMPTS.output;
}

export function createBlankQuiz() {
  return {
    title: "",
    description: "",
    time_limit_per_question: 20,
    is_public: true,
    questions_payload: [],
    tags: [],
  };
}

export function createMCQQuestion() {
  return {
    question_type: "multiple_choice",
    question_text: "",
    points: 100,
    difficulty: "medium",
    answers: [
      { answer_text: "", is_correct: false, order: 1 },
      { answer_text: "", is_correct: false, order: 2 },
    ],
  };
}

export function createPollQuestion() {
  return {
    question_type: "poll",
    question_text: "",
    points: 0,
    show_results_after: true,
    allow_anonymous: true,
    answers: [
      { answer_text: "", order: 1, response_count: 0 },
      { answer_text: "", order: 2, response_count: 0 },
    ],
  };
}

export function createCodeAnalysisQuestion() {
  return {
    question_type: "code_analysis",
    question_text: getCodeQuestionPrompt("output"),
    points: 100,
    difficulty: "medium",
    language: "python",
    analysis_type: "output",
    code_snippet: getCodeTemplate("python"),
    answers: [
      { answer_text: "", is_correct: false, order: 1 },
      { answer_text: "", is_correct: false, order: 2 },
    ],
  };
}

export function createTypeAnswerQuestion() {
  return {
    question_type: "type_answer",
    question_text: "",
    points: 100,
    correct_answers: [""],
    case_sensitive: false,
    allow_partial_match: false,
    max_length: 200,
  };
}

export function createCodeDragDropQuestion() {
  return {
    question_type: "code_drag_drop",
    question_text: "",
    points: 100,
    code_blocks: ["", ""],
    correct_order: ["", ""],
  };
}

export const QUESTION_CREATORS = {
  multiple_choice: createMCQQuestion,
  poll: createPollQuestion,
  type_answer: createTypeAnswerQuestion,
  code_analysis: createCodeAnalysisQuestion,
  code_drag_drop: createCodeDragDropQuestion,
};
