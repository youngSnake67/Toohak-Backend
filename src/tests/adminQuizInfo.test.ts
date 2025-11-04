import { adminAuthRegister } from '../auth';
import { ToohakError } from '../toohakError';
import { adminQuizCreate, adminQuizInfo } from '../quiz';
import { clear } from '../other';
import { getUserIdFromSession } from '../sessions';
import { AuthSuccess, QuizIdReturn, QuizInfo } from '../interfaces';
import { ERROR_TYPES } from '../constants';

// Reusable test data variables

// Default user details for basic tests
const VALID_EMAIL = 'test@gmail.com';
const VALID_PASSWORD = 'Password123#';
const VALID_FIRST_NAME = 'Mahd';
const VALID_LAST_NAME = 'Zahid';

// Details for testing scenarios with multiple users
const VALID_EMAIL_USER1 = 'test1@gmail.com';
const VALID_FIRST_NAME_USER1 = 'George';
const VALID_LAST_NAME_USER1 = 'Jacob';
const VALID_EMAIL_USER2 = 'test2@gmail.com';
const VALID_FIRST_NAME_USER2 = 'Hyder';
const VALID_LAST_NAME_USER2 = 'Shah';

// Quiz data for creation and verification
const QUIZ_NAME = 'Sample Quiz';
const QUIZ_DESCRIPTION = 'This is a sample quiz description';
const QUIZ_NAME1 = 'Quiz 1';
const QUIZ_DESCRIPTION1 = 'Sample quiz 1 description';
const QUIZ_NAME2 = 'Quiz 2';
const QUIZ_DESCRIPTION2 = 'Sample quiz 2 description';
const QUIZ_DESCRIPTION_EMPTY = '';

// Invalid data
const INVALID_USER_ID = -1;
const INVALID_QUIZ_ID = 1;

// Test suite for the adminQuizInfo function
describe('adminQuizInfo', () => {
  // Reset the state of the application before each test
  beforeEach(() => {
    clear();
  });

  // Success cases

  // Test basic successful retrieval of quiz information
  test('Returns correct quiz info for a valid user and quiz', () => {
    const user = adminAuthRegister(
      VALID_EMAIL,
      VALID_PASSWORD,
      VALID_FIRST_NAME,
      VALID_LAST_NAME
    ) as AuthSuccess;
    const userId = getUserIdFromSession(user.session) as number;

    const quiz = adminQuizCreate(
      userId,
      QUIZ_NAME,
      QUIZ_DESCRIPTION
    ) as QuizIdReturn;

    const result = adminQuizInfo(userId, quiz.quizId) as QuizInfo;

    // Verify that all returned details match the QuizInfo interface
    expect(result).toStrictEqual({
      quizId: quiz.quizId,
      name: QUIZ_NAME,
      timeCreated: expect.any(Number),
      timeLastEdited: expect.any(Number),
      description: QUIZ_DESCRIPTION,
      numQuestions: 0,
      questions: [],
      timeLimit: 0,
      thumbnailUrl: undefined
    });
  });

  // Test retrieval of a quiz with an empty description string
  test('Returns correct quiz info even if description is empty', () => {
    const user = adminAuthRegister(
      VALID_EMAIL,
      VALID_PASSWORD,
      VALID_FIRST_NAME,
      VALID_LAST_NAME
    ) as AuthSuccess;
    const userId = getUserIdFromSession(user.session) as number;

    const quiz = adminQuizCreate(
      userId,
      QUIZ_NAME,
      QUIZ_DESCRIPTION_EMPTY
    ) as QuizIdReturn;

    const result = adminQuizInfo(userId, quiz.quizId) as QuizInfo;

    // Check that the empty description is handled correctly within the new structure
    expect(result).toStrictEqual({
      quizId: quiz.quizId,
      name: QUIZ_NAME,
      timeCreated: expect.any(Number),
      timeLastEdited: expect.any(Number),
      description: QUIZ_DESCRIPTION_EMPTY,
      numQuestions: 0,
      questions: [],
      timeLimit: 0,
      thumbnailUrl: undefined
    });
  });

  // Ensures that info for different quizzes owned by the same user can be fetched correctly
  test('Multiple quizzes for same user can be retrieved correctly', () => {
    const user = adminAuthRegister(
      VALID_EMAIL,
      VALID_PASSWORD,
      VALID_FIRST_NAME,
      VALID_LAST_NAME
    ) as AuthSuccess;
    const userId = getUserIdFromSession(user.session) as number;

    const quiz1 = adminQuizCreate(
      userId,
      QUIZ_NAME1,
      QUIZ_DESCRIPTION1
    ) as QuizIdReturn;

    const quiz2 = adminQuizCreate(
      userId,
      QUIZ_NAME2,
      QUIZ_DESCRIPTION2
    ) as QuizIdReturn;

    // Retrieve info for both quizzes
    const result1 = adminQuizInfo(userId, quiz1.quizId) as QuizInfo;
    const result2 = adminQuizInfo(userId, quiz2.quizId) as QuizInfo;

    // Verify the first quiz's data
    expect(result1).toStrictEqual({
      quizId: quiz1.quizId,
      name: QUIZ_NAME1,
      timeCreated: expect.any(Number),
      timeLastEdited: expect.any(Number),
      description: QUIZ_DESCRIPTION1,
      numQuestions: 0,
      questions: [],
      timeLimit: 0,
      thumbnailUrl: undefined
    });

    // Verify the second quiz's data
    expect(result2).toStrictEqual({
      quizId: quiz2.quizId,
      name: QUIZ_NAME2,
      timeCreated: expect.any(Number),
      timeLastEdited: expect.any(Number),
      description: QUIZ_DESCRIPTION2,
      numQuestions: 0,
      questions: [],
      timeLimit: 0,
      thumbnailUrl: undefined
    });
  });

  // Error cases

  // Test for UNAUTHORISED error when the user ID does not exist
  test('Returns error if userId is invalid/DNE', () => {
    // Use an arbitrary, non-existent user ID
    try {
      adminQuizInfo(INVALID_USER_ID, INVALID_QUIZ_ID);
      fail('Expected error to be thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(ToohakError);
      expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.UNAUTHORISED);
      expect((err as ToohakError).message).toStrictEqual(expect.any(String));
    }
  });

  // Test for INVALID_QUIZ_ID error when the quiz ID does not exist for a valid user
  test('Returns error if quizId is invalid/DNE', () => {
    const user = adminAuthRegister(
      VALID_EMAIL,
      VALID_PASSWORD,
      VALID_FIRST_NAME,
      VALID_LAST_NAME
    ) as AuthSuccess;
    const userId = getUserIdFromSession(user.session) as number;

    // Use a valid user but an arbitrary, non-existent quiz ID
    try {
      adminQuizInfo(userId, 9999);
      fail('Expected error to be thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(ToohakError);
      expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.INVALID_QUIZ_ID);
      expect((err as ToohakError).message).toStrictEqual(expect.any(String));
    }
  });

  // Test for INVALID_QUIZ_ID error when a user tries to access a quiz they do not own
  test('Returns error if quizId exists but is owned by another user', () => {
    const user1 = adminAuthRegister(
      VALID_EMAIL_USER1,
      VALID_PASSWORD,
      VALID_FIRST_NAME_USER1,
      VALID_LAST_NAME_USER1
    ) as AuthSuccess;
    const user1Id = getUserIdFromSession(user1.session) as number;

    const user2 = adminAuthRegister(
      VALID_EMAIL_USER2,
      VALID_PASSWORD,
      VALID_FIRST_NAME_USER2,
      VALID_LAST_NAME_USER2
    ) as AuthSuccess;
    const user2Id = getUserIdFromSession(user2.session) as number;

    const quiz = adminQuizCreate(
      user1Id,
      QUIZ_NAME,
      QUIZ_DESCRIPTION
    ) as QuizIdReturn;

    // User 2 attempts to get info for User 1's quiz
    try {
      adminQuizInfo(user2Id, quiz.quizId);
      fail('Expected error to be thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(ToohakError);
      expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.INVALID_QUIZ_ID);
      expect((err as ToohakError).message).toStrictEqual(expect.any(String));
    }
  });
});
