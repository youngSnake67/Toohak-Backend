// Common Interfaces

/**
 * Standard shape for an error object returned by the API.
 */
export interface ErrorObject {
  error: string;
  message: string;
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
}

/**
 * Represents an active user session. For Iteration 2, sessions replace
 * direct use of userId for authentication.
 */
export interface Session {
  sessionId: string; // A unique session token
  uId: number; // The user ID this session belongs to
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
}

// API Return Types

/**
 * Return object for a successful HTTP-based authentication (login/register) in Iteration 2.
 * The token is the unique sessionId.
 */
export interface AuthSuccess {
  token: string;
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
 * Return object for the adminQuizInfo route, containing detailed quiz info.
 */
export interface QuizInfo {
  quizId: number;
  name: string;
  timeCreated: number;
  timeLastEdited: number;
  description: string;
}

/**
 * Returned object for a successful registration.
 */
export interface AuthRegisterSuccess {
  userId: number;
}
