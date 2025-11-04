// Common Interfaces

/**
 * Standard shape for an error object returned by the API.
 */
export interface ErrorObject {
  error: string;
  message: string;
}

/**
 * Represents an object that may be passed to echo
 * with an optional 'echo' property.
 */
export interface EchoObject {
  echo?: string;
}

/**
 * Represents an empty object, commonly returned on successful
 * operations that don't need to send back any data (e.g., update, delete).
 */
export interface EmptyObject {
  [key: string]: never;
}

// Internal Data Structures

/**
 * Represents the structure of a User object as it is stored internally
 * in the dataStore. This includes sensitive information like the password.
 */
export interface StoredUser {
  userId: number;
  nameFirst: string;
  nameLast: string;
  email: string;
  password: string;
  passwordHistory: string[];
  numSuccessfulLogins: number;
  numFailedPasswordsSinceLastLogin: number;
}

/**
 * Represents a single answer to a quiz question, as stored internally.
 */
export interface StoredAnswer {
  answerId: number;
  answer: string;
  correct: boolean;
  colour: string;
}

/**
 * Represents a single question body within a quiz (without questionId).
 */
export interface QuestionBody {
  question: string;
  timeLimit: number;
  points: number;
  thumbnailUrl: string;
  answerOptions: StoredAnswer[];
}

/**
 * Represents a single question within a quiz, as stored internally.
 */
export interface StoredQuestion {
  questionId: number;
  question: string;
  timeLimit: number; // timeLimit in seconds
  points: number;
  thumbnailUrl: string;
  answerOptions: StoredAnswer[];
}

/**
 * Represents the structure of a Quiz object as it is stored internally
 * in the dataStore. It includes all quiz details and a link to its owner.
 */
export interface StoredQuiz {
  quizId: number;
  ownerId: number; // The userId of the user who owns this quiz.
  name: string;
  description: string;
  timeCreated: number;
  timeLastEdited: number;
  thumbnailUrl?: string; // Optional because it's added in Iteration 2
  questions: StoredQuestion[]; // Added for Iteration 2
}

/**
 * Represents an active user session. For Iteration 2, sessions replace
 * direct use of userId for authentication.
 */
export interface Session {
  sessionId: string; // A unique session token
  userId: number; // The user ID this session belongs to
}

/**
 * Defines the entire shape of the application's data store.
 * This is the master interface for the object in `src/dataStore.ts`.
 */
export interface DataStore {
  users: StoredUser[];
  quizzes: StoredQuiz[];
  sessions: Session[];
  quizIdCounter: number;
  questionIdCounter: number;
  answerIdCounter: number;
}

// API Return Types

/**
 * Return object for a successful HTTP-based authentication (login/register) in Iteration 2.
 * The session is the unique sessionId.
 */
export interface AuthSuccess {
  session: string;
}

/**
 * Return object for routes that provide a user's details.
 */
export interface UserDetails {
  user: {
    userId: number;
    name: string;
    email: string;
    numSuccessfulLogins: number;
    numFailedPasswordsSinceLastLogin: number;
  };
}

/**
 * Shape of a single quiz object in the list returned by adminQuizList.
 */
export interface QuizListItem {
  quizId: number;
  name: string;
}

/**
 * Return object for the adminQuizList route.
 */
export interface QuizListReturn {
  quizzes: QuizListItem[];
}

/**
 * Return object for the adminQuizCreate route.
 */
export interface QuizIdReturn {
  quizId: number;
}

/**
 * Return object for the adminQuizQuestionCreate route.
 */
export interface QuestionIdReturn {
  questionId: number;
}

/**
 * Represents a single answer as returned by the API.
 * This matches the swagger spec for an answer within a quiz's question list.
 */
export interface AnswerReturn {
  answerId: number;
  answer: string;
  colour: string;
  correct: boolean;
}

/**
 * Represents a single question as returned by the API.
 * This matches the swagger spec for a question within a quiz's details.
 */
export interface QuestionReturn {
  questionId: number;
  question: string;
  timeLimit: number;
  thumbnailUrl: string;
  points: number;
  answerOptions: AnswerReturn[];
}

/**
 * UPDATED: Return object for the adminQuizInfo route, containing detailed quiz info
 * as required by the Iteration 2 swagger specification.
 */
export interface QuizInfo {
  quizId: number;
  name: string;
  timeCreated: number;
  timeLastEdited: number;
  description: string;
  numQuestions: number;
  questions: QuestionReturn[];
  timeLimit: number; // Sum of the timeLimit of all questions in the quiz.
  thumbnailUrl?: string;
}

// Game State Interfaces

/**
 * Represents a running instance of a quiz (i.e. game session)
 * atQuestion will have 0 for lobby/end but otherwise the index of the question
 */
export interface GameSession {
  gameSessionId: number;
  quizId: number;
  state: 'LOBBY' | 'QUESTION_COUNTDOWN' | 'QUESTION_OPEN' | 'QUESTION_CLOSE' | 'ANSWER_SHOW' | 'FINAL_RESULTS' | 'END';
  atQuestion: number;
  players: Player[];
  questions: StoredQuestion[];
  questionOpenTime: number; 
}

/**
 * Represents a player participating in a specific game session
 * Stored within a GameSession object
 */
export interface Player {
  playerId: number;
  name: string;
  answers: PlayerAnswer[];
  score: number;
}

/**
 * Represents a single answer submitted by a player for a specific question
 * Stored within a Player object
 */
export interface PlayerAnswer {
  questionPosition: number;
  answerIds: number[];
  submittedAt: number; 
}