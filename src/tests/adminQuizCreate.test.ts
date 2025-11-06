import { adminAuthRegister } from '../auth';
import { ToohakError } from '../toohakError';
import { adminQuizCreate, adminQuizInfo } from '../quiz';
import { clear } from '../other';
import { getUserIdFromSession } from '../sessions';
import { AuthSuccess, QuizIdReturn, QuizInfo } from '../interfaces';
import { ERROR_TYPES } from '../constants';

// Main user variables
const USER_EMAIL = 'z5476687@unsw.edu.au';
const USER_PASSWORD = 'Iamkimchhoeu123';
const NAME_FIRST = 'Kim';
const NAME_LAST = 'Chhoeu';

// Test specific variables
const VALID_NAME = 'Valid quiz';
const SECOND_VALID_NAME = 'Valid quiz 2';
const VALID_DESC = 'Valid quiz description';

// Name length boundary tests
const THREE_CHAR_NAME = 'Dog';
const THIRTY_CHAR_NAME = 'AQuizNameThatIs30CharactersLng';
const SHORT_NAME = 'Hi';
const LONG_NAME = 'Super long name longer than 30 characters';

// Description length boundary tests
const NO_DESC = '';
const HUNDRED_CHAR = 'a'.repeat(100);
const OVER_HUNDRED_CHAR = 'a'.repeat(101);

// Invalid input tests
const INVALID_CHAR_NAME = 'Invalid@#@!';
const INVALID_USER_ID = -1;

describe('Success test cases', () => {
  let userId: number;

  // Reset the state of the application before running tests according to spec
  beforeEach(() => {
    clear();
    const user = adminAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST) as AuthSuccess;
    userId = getUserIdFromSession(user.session) as number;
  });

  // A valid user can create a quiz with a valid name and description.
  // This test now also verifies the initial state of the created quiz.
  test('Valid user successfully creates a quiz with the correct initial state', () => {
    // Action: Create the quiz
    const quiz = adminQuizCreate(userId, VALID_NAME, VALID_DESC) as QuizIdReturn;

    // Check the direct return value
    expect(quiz).toStrictEqual({
      quizId: expect.any(Number),
    });

    // Check the side effect by fetching the quiz's data
    const newQuizId = quiz.quizId;
    const quizInfo = adminQuizInfo(userId, newQuizId) as QuizInfo;

    // Check that the created quiz has the correct default properties
    expect(quizInfo).toMatchObject({
      quizId: newQuizId,
      name: VALID_NAME,
      description: VALID_DESC,
      numQuestions: 0,
      questions: [],
      timeLimit: 0,
      thumbnailUrl: undefined // (Unitialised state)
    });
  });

  // A valid user can create a quiz of name that is exactly 3 characters
  // Function is expected to return a unique quizId
  test('Valid user successfully creates a quiz with a 3 character name', () => {
    const quiz = adminQuizCreate(userId, THREE_CHAR_NAME, VALID_DESC) as QuizIdReturn;

    expect(quiz).toStrictEqual({
      quizId: expect.any(Number),
    });
  });

  // A valid user can create a quiz of name that is exactly 30 characters
  // Function is expected to return a unique quizId
  test('Valid user successfully creates a quiz with a 30 character name', () => {
    const quiz = adminQuizCreate(userId, THIRTY_CHAR_NAME, VALID_DESC) as QuizIdReturn;

    expect(quiz).toStrictEqual({
      quizId: expect.any(Number),
    });
  });

  // A valid user can create a quiz with an empty description
  // Function is expected to return a unique quizId
  test('Valid user successfully creates a quiz with an empty description', () => {
    const quiz = adminQuizCreate(userId, VALID_NAME, NO_DESC) as QuizIdReturn;

    expect(quiz).toStrictEqual({
      quizId: expect.any(Number),
    });
  });

  // A valid user can create a quiz with a description that is exactly 100 characters long
  // Function is expected to return a unique quizId
  test('Valid user successfully creates a quiz with a 100 character long description', () => {
    const quiz = adminQuizCreate(userId, VALID_NAME, HUNDRED_CHAR) as QuizIdReturn;

    expect(quiz).toStrictEqual({
      quizId: expect.any(Number),
    });
  });

  // A valid user can create multiple unique quizzes
  // Functions are expected to return unique quizIds
  test('Valid user successfully creates more than one quiz that each have unique quizIds', () => {
    const quiz1 = adminQuizCreate(userId, VALID_NAME, VALID_DESC) as QuizIdReturn;
    const quiz2 = adminQuizCreate(userId, SECOND_VALID_NAME, VALID_DESC) as QuizIdReturn;

    expect(quiz1).toStrictEqual({
      quizId: expect.any(Number),
    });
    expect(quiz2).toStrictEqual({
      quizId: expect.any(Number),
    });

    // Ensure the generated IDs are not the same
    expect(quiz1.quizId).not.toStrictEqual(quiz2.quizId);
  });
});

describe('Error test cases', () => {
  let userId: number;

  // Reset the state of the application before running tests according to spec
  beforeEach(() => {
    clear();
    const user = adminAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST) as AuthSuccess;
    userId = getUserIdFromSession(user.session) as number;
  });

  // Error handling UNAUTHORISED
  // i.e. Fails to create quiz with an invalid userId
  test('Invalid/non-existent user attempts to create a quiz', () => {
    const userInvalid = INVALID_USER_ID;
    try {
      adminQuizCreate(userInvalid, VALID_NAME, VALID_DESC);
      fail('Expected error to be thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(ToohakError);
      expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.UNAUTHORISED);
      expect((err as ToohakError).message).toStrictEqual(expect.any(String));
    }
  });

  // Error handling INVALID_QUIZ_NAME
  // i.e. Fails to create a quiz - name shorter than 3 characters
  test('User attempts to create a quiz with a name shorter than 3 characters', () => {
    try {
      adminQuizCreate(userId, SHORT_NAME, VALID_DESC);
      fail('Expected error to be thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(ToohakError);
      expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.INVALID_QUIZ_NAME);
      expect((err as ToohakError).message).toStrictEqual(expect.any(String));
    }
  });

  // Error handling INVALID_QUIZ_NAME
  // i.e. Fails to create a quiz - name longer than 30 characters
  test('User attempts to create a quiz with a name longer than 30 characters', () => {
    try {
      adminQuizCreate(userId, LONG_NAME, VALID_DESC);
      fail('Expected error to be thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(ToohakError);
      expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.INVALID_QUIZ_NAME);
      expect((err as ToohakError).message).toStrictEqual(expect.any(String));
    }
  });

  // Error handling INVALID_QUIZ_NAME
  // i.e. Fails to create a quiz - name contains invalid characters
  test('User attempts to create a quiz with a name that has invalid characters', () => {
    try {
      adminQuizCreate(userId, INVALID_CHAR_NAME, VALID_DESC);
      fail('Expected error to be thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(ToohakError);
      expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.INVALID_QUIZ_NAME);
      expect((err as ToohakError).message).toStrictEqual(expect.any(String));
    }
  });

  // Error handling DUPLICATE_QUIZ_NAME
  // i.e. Fails to create a quiz with a name that another quiz already has
  test('User attempts to create a quiz with a duplicate name they used for a previously created quiz', () => {
    // Create the first quiz
    adminQuizCreate(userId, VALID_NAME, VALID_DESC);
    // Attempt to create a second quiz with the same name
    try {
      adminQuizCreate(userId, VALID_NAME, VALID_DESC);
      fail('Expected error to be thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(ToohakError);
      expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.DUPLICATE_QUIZ_NAME);
      expect((err as ToohakError).message).toStrictEqual(expect.any(String));
    }
  });

  // Error handling INVALID_DESCRIPTION
  // i.e. Fails to create a quiz with a description longer than 100 characters
  test('User attempts to create a quiz with a description longer than 100 characters', () => {
    try {
      adminQuizCreate(userId, VALID_NAME, OVER_HUNDRED_CHAR);
      fail('Expected error to be thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(ToohakError);
      expect((err as ToohakError).error).toStrictEqual(ERROR_TYPES.INVALID_DESCRIPTION);
      expect((err as ToohakError).message).toStrictEqual(expect.any(String));
    }
  });
});
