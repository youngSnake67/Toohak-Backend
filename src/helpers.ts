import { getData } from './dataStore';
import validator from 'validator';
import { StoredUser, ErrorObject, StoredQuiz } from './interfaces';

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