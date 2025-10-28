import { getData } from './dataStore';
import validator from 'validator';
import { StoredUser, ErrorObject, StoredQuiz } from './interfaces';

// CONSTANTS
const VALID_COLOURS = ['red', 'blue', 'green', 'yellow', 'purple', 'pink', 'orange'];

/**
 * Generates a specified number of unique, random colors from the valid set.
 *
 * @param {number} count - The number of unique colors to generate.
 *
 * @returns {string[]} An array of unique color strings.
 */
export function getRandomColours(count: number): string[] {
  const shuffled = [...VALID_COLOURS].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
}

/**
 * A simple helper to create a standardized error object.
 *
 * @param type - The error type string (e.g. 'UNAUTHORISED').
 * @param message - The error message.
 *
 * @returns {ErrorObject} - A formatted error object.
 */
export function createError(type: string, message: string): ErrorObject {
  return {
    error: type,
    message: message
  };
}

/**
 * Finds a user by their userId.
 *
 * @param userId - The ID of the user to find.
 *
 * @returns {StoredUser | undefined} - if found, otherwise undefined.
 */
export function findUserById(userId: number): StoredUser | undefined {
  return getData().users.find(user => user.userId === userId);
}

/**
 * Finds a user by their email.
 *
 * @param email - The email of the user to find.
 *
 * @returns {StoredUser | undefined} - if found, otherwise undefined.
 */
export function findUserByEmail(email: string): StoredUser | undefined {
  return getData().users.find(user => user.email === email);
}

/**
 * Finds a quiz by its quizId and verifies whether they own that quiz or not.
 *
 * @param userId - The ID of the user who should own the quiz.
 * @param quizId - The ID of the quiz to find.
 *
 * @returns {{ quiz: StoredQuiz } | ErrorObject} - An object containing the quiz if found, otherwise error object.
 */
export function findAndVerifyQuizOwner(userId: number, quizId: number): { quiz: StoredQuiz } | ErrorObject {
  // Fetch data and perform main find functionality
  const data = getData();
  const quiz = data.quizzes.find(quiz => quiz.quizId === quizId);

  // Error handling
  if (!quiz || quiz.ownerId !== userId) {
    return createError('INVALID_QUIZ_ID', 'Quiz ID not found or user does not own quiz.');
  }
  return { quiz };
}

/**
 * Validates the format and of an email address and whether it is available or not.
 *
 * @param email - The email to validate.
 * @param currentUserId (optional) - ID of the user being updated, to exclude their own email from the availability check.
 *
 * @returns {ErrorObject | null} - Error object if validation fails, otherwise null.
 */
export function validateEmail(email: string, currentUserId?: number): ErrorObject | null {
  if (!validator.isEmail(email)) {
    return createError('INVALID_EMAIL', 'The email format is not valid');
  }

  const emailTaken = getData().users.find(user => user.email === email && user.userId !== currentUserId);
  if (emailTaken) {
    return createError('INVALID_EMAIL', 'Email has been taken');
  }

  return null;
}

/**
 * Validates the format of a user's first/last name.
 *
 * @param name - The name string to validate.
 * @param nameType - A string to customize error message. e.g. first/last name
 *
 * @returns {ErrorObject | null} - Error object if validation fails, otherwise null.
 */
export function validateName(name: string, nameType: string): ErrorObject | null {
  // Declare whether error will regard first name or last name
  let errorType;

  if (nameType === 'first') {
    errorType = 'INVALID_FIRST_NAME';
  } else if (nameType === 'last') {
    errorType = 'INVALID_LAST_NAME';
  } else {
    return null;
  }

  // Error handling for incorrect name format
  if (name.length < 2 || name.length > 20) {
    return createError(errorType as string, `${nameType} name has invalid length`);
  }

  if (!/^[a-zA-Z\s'-]+$/.test(name)) {
    return createError(errorType as string, `${nameType} name contains invalid characters`);
  }

  return null;
}

/**
 * Validates the format of a password.
 *
 * @param password - The password string to validate.
 *
 * @returns {ErrorObject | null} - Error object if validation fails, otherwise null.
 */
export function validatePassword(password: string): ErrorObject | null {
  // Error handling for invalid password length
  if (password.length < 8) {
    return createError('INVALID_PASSWORD', 'Password must be at least 8 characters long.');
  }

  // Error handling for invalid characters
  if (!/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
    return createError('INVALID_PASSWORD', 'Password must contain at least one letter and one number.');
  }

  return null;
}

/**
 * Validates the format and uniqueness of a quiz name for a specific user
 *
 * @param name - The quiz name to validate
 * @param userId - The ID of the user who owns the quiz
 * @param quizId (optional) - The ID of the quiz being updated, for exclusion from the duplicate checked
 *
 * @returns {ErrorObject | null} - Error object if validation fails, otherwise null.
 */
export function validateQuizName(name: string, userId: number, quizId?: number): ErrorObject | null {
  if (name.length < 3 || name.length > 30) {
    return createError('INVALID_QUIZ_NAME', 'Name must be between 3 and 30 characters long');
  }

  if (!/^[a-zA-Z0-9 ]+$/.test(name)) {
    return createError('INVALID_QUIZ_NAME', 'Name has invalid characters bro');
  }

  const isDuplicate = getData().quizzes.some(quiz => quiz.ownerId === userId && quiz.name === name && quiz.quizId !== quizId);

  if (isDuplicate) {
    return createError('DUPLICATE_QUIZ_NAME', 'Name is already used by another quiz you own');
  }

  return null;
}

/**
 * Validates the length of a quiz description
 *
 * @param description - The description string to validate
 *
 * @returns {ErrorObject | null} - Error object if validation fails, otherwise null
 */
export function validateQuizDescription(description: string): ErrorObject | null {
  if (description.length > 100) {
    return createError('INVALID_DESCRIPTION', 'Description cannot be more 100 characters long');
  }

  return null;
}

/**
 * Big helper function that validates all properties of a question body object for creating/updating a question
 *
 * @param questionBody - The question object from the request
 * @param quiz - The parent quiz object, needed to check total timeLimit
 * @param existingQuestionId (optional) - ID of the question being updated, for timeLimit calculation
 *
 * @returns {ErrorObject | null} - Error object if any validation fails, otherwise null
 */
export function validateQuestionBody(
  questionBody: {
    question: string;
    timeLimit: number;
    points: number;
    thumbnailUrl: string;
    answerOptions: { answer: string; correct: boolean }[];
  },
  quiz: StoredQuiz,
  existingQuestionId?: number
): ErrorObject | null {
  // INVALID_QUESTION error handling
  if (questionBody.question.length < 5 || questionBody.question.length > 50) {
    return createError('INVALID_QUESTION', 'Question string must be between 5 and 50 characters');
  }

  if (questionBody.points < 1 || questionBody.points > 10) {
    return createError('INVALID_QUESTION', 'Points must be between 1 and 10');
  }

  // INVALID_answerOptions error handling
  const { answerOptions } = questionBody;

  if (answerOptions.length < 2 || answerOptions.length > 6) {
    return createError('INVALID_answerOptions', 'Must provide between 2 and 6 answerOptions');
  }

  if (!answerOptions.some(answer => answer.correct)) {
    return createError('INVALID_answerOptions', 'At least one answer must be correct');
  }

  const answerOptionstrings = answerOptions.map(answer => answer.answer);

  if (new Set(answerOptionstrings).size !== answerOptionstrings.length) {
    return createError('INVALID_answerOptions', 'Answer strings must not be duplicates');
  }

  for (const answer of answerOptions) {
    if (answer.answer.length < 1 || answer.answer.length > 30) {
      return createError('INVALID_answerOptions', 'Each answer must be between 1 and 30 characters');
    }
  }

  // INVALID_TIMELIMIT error handling
  const currentTimeLimit = quiz.questions.reduce((sum, question) => {
    if (question.questionId === existingQuestionId) {
      return sum;
    } else {
      return sum + question.timeLimit;
    }
  }, 0);

  if (questionBody.timeLimit <= 0) {
    return createError('INVALID_TIMELIMIT', 'Question timeLimit must be a positive number.');
  }

  if (currentTimeLimit + questionBody.timeLimit > 180) {
    return createError('INVALID_TIMELIMIT', 'Total quiz timeLimit cannot exceed 3 minutes');
  }

  // INVALID_THUMBNAIL error handling
  const { thumbnailUrl } = questionBody;
  if (thumbnailUrl === '') {
    return createError('INVALID_THUMBNAIL', 'Thumbnail URL cannot be an empty string');
  }

  if (!thumbnailUrl.startsWith('http://') && !thumbnailUrl.startsWith('https://')) {
    return createError('INVALID_THUMBNAIL', 'Thumbnail URL must start with http:// or https://');
  }

  if (!/\.(jpg|jpeg|png)$/i.test(thumbnailUrl)) {
    return createError('INVALID_THUMBNAIL', 'Thumbnail URL must end with .jpg, .jpeg, or .png');
  }

  return null;
}

/**
 * Returns the current time as a Unix timestamp in seconds.
 *
 * @returns {number} - The current Unix timestamp.
 */
export function getCurrentUnixTimestamp(): number {
  return Math.floor(Date.now() / 1000);
};

/**
 * Checks if a given result object is an ErrorObject.
 *
 * @param result - The object to check, which potentailly is an ErrorObject from a function result.
 * @returns {boolean} - True if the object is an ErrorObject, false otherwise.
 */
export function hasError(result: object): result is ErrorObject {
  return (result as ErrorObject).error !== undefined;
}
