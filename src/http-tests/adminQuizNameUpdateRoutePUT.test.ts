import { 
  reqQuizCreate, 
  reqAuthRegister, 
  reqQuizInfo, 
  reqQuizNameUpdate, 
  reqClear 
} from './wrappers';
import { AuthSuccess, QuizIdReturn, QuizInfo } from '../interfaces';
import { HTTP_STATUS, ERROR_TYPES } from '../constants';

// Reusable Test Data

// User details for creating test accounts
const VALID_EMAIL = 'funky.email@gmail.com';
const ANOTHER_VALID_EMAIL = 'cool.email@gmail.com';
const VALID_PASSWORD = 'Averyvalidpassword3';
const VALID_USER_NAME = 'Yuva';
const VALID_USER_LAST_NAME = 'Nagia';
const EMPTY_STRING = '';

// An arbitrary session for error testing
const INVALID_SESSION = 'invalid-session-token';

// Quiz names and descriptions for various test scenarios
const QUIZ_NAME = 'Yuva quiz';
const QUIZ_NAME2 = 'Yuva quiz2';
const QUIZ_NAME3 = 'Yuva quiz3';
const VALID_DESCRIPTION = 'a very nice description';
const NEW_NAME = 'A better name';

// An arbitrary ID for error testing
const NON_EXISTENT_QUIZ_ID = -1;

// Invalid names for testing validation rules
const OVERLY_LONG_NAME = 'This quiz name is very much way too longgggg';
const TOO_SHORT_NAME = 'ha';
const INVALID_QUIZ_NAME = '#21 %31w';
const INVALID_QUIZ_NAME2 = '543@!*';

// Test suite for the reqQuizNameUpdate function
describe('Tests for PUT /v1/admin/quiz/:quizid/name route', () => {
  // Define state variables to hold IDs created in the setup
  let userSession: string;
  let firstQuizId: number;
  let secondQuizId: number;
  let secondUserSession: string;

  // This block runs before each test to set up a consistent initial state
  beforeEach(() => {
    reqClear();

    // Register a primary user
    let res = reqAuthRegister( VALID_EMAIL, VALID_PASSWORD, VALID_USER_NAME, VALID_USER_LAST_NAME);
    userSession = (res.body as AuthSuccess).session;

    // Create one quiz for the primary user
    res = reqQuizCreate( userSession, QUIZ_NAME, VALID_DESCRIPTION);
    firstQuizId = (res.body as QuizIdReturn).quizId;

    // Register a secondary user for ownership tests
    res = reqAuthRegister( ANOTHER_VALID_EMAIL, VALID_PASSWORD, VALID_USER_NAME, VALID_USER_LAST_NAME);
    secondUserSession = (res.body as AuthSuccess).session;

    // Create two quizzes for the secondary user to test for name duplication
    res = reqQuizCreate( secondUserSession, QUIZ_NAME2, VALID_DESCRIPTION);
    secondQuizId = (res.body as QuizIdReturn).quizId;

    reqQuizCreate( secondUserSession, QUIZ_NAME3, VALID_DESCRIPTION);
  });

  // Grouping for successful update scenarios
  describe('Success cases', () => {
    // Checks that the function returns an empty object on success
    test('The function returns an empty object', () => {
      const res = reqQuizNameUpdate(userSession, firstQuizId, NEW_NAME);

      expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
      expect(res.body).toStrictEqual({});
    });

    // Checks that the function's name has been updated in data
    test('Updated name to "a better name"', () => {
      const BEFORE_UPDATE = Math.floor(Date.now() / 1000);

      let res = reqQuizNameUpdate(userSession, firstQuizId, NEW_NAME);
      expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);

      res = reqQuizInfo(userSession, firstQuizId);
      expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);

      // Verify the name and other details are correct
      expect(res.body).toStrictEqual({
        quizId: firstQuizId,
        name: NEW_NAME,
        timeCreated: expect.any(Number),
        timeLastEdited: expect.any(Number),
        description: VALID_DESCRIPTION,
        numQuestions: 0,
        thumbnailUrl: '',
        questions: [],
        timeLimit: 0,
      });

      // Check that the timeLastEdited was updated
      expect((res.body as QuizInfo).timeLastEdited).toBeGreaterThanOrEqual(BEFORE_UPDATE);
    });

    // Checks that multiple updates to the same quiz works as expected
    test('Updated to new name, then updated back to old name', () => {
      // First update: change the quiz to the new name
      let res = reqQuizNameUpdate(userSession, firstQuizId, NEW_NAME);
      expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);

      res = reqQuizInfo(userSession, firstQuizId);
      expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
      expect((res.body as QuizInfo).name).toStrictEqual(NEW_NAME);

      // Second update: change the quiz back to the original name
      res = reqQuizNameUpdate(userSession, firstQuizId, QUIZ_NAME);
      expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);

      res = reqQuizInfo(userSession, firstQuizId);
      expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
      expect((res.body as QuizInfo).name).toStrictEqual(QUIZ_NAME);
    });

    // Checks that updating a quiz to its current name is a valid operation
    test('No error when a quiz has the same name, owner and quizId', () => {
      const res = reqQuizNameUpdate(secondUserSession, secondQuizId, QUIZ_NAME2);

      expect(res.statusCode).toStrictEqual(HTTP_STATUS.OK);
      expect(res.body).toStrictEqual({});
    });
  });

  // Grouping for failure scenarios
  describe('Error cases', () => {
    // Missing session header should return UNAUTHORISED
    test('Returns UNAUTHORISED when session header is empty', () => {
      // Call the route wrapper with an empty string to simulate a missing header
      const quizId = 1; // Any quiz ID will do since auth check happens first
      const response = reqQuizNameUpdate(EMPTY_STRING, quizId, NEW_NAME);

      expect(response.statusCode).toStrictEqual(HTTP_STATUS.UNAUTHORISED);
      expect(response.body).toStrictEqual({
        error: ERROR_TYPES.UNAUTHORISED,
        message: expect.any(String),
      });
    });

    // Test the case that the session given does not exist, expecting an error
    test('Session is not valid', () => {
      const res = reqQuizNameUpdate(INVALID_SESSION, secondQuizId, NEW_NAME);

      expect(res.statusCode).toStrictEqual(HTTP_STATUS.UNAUTHORISED);
      expect((res.body)).toStrictEqual({
        error: ERROR_TYPES.UNAUTHORISED,
        message: expect.any(String)
      });
    });

    // Test the case that the name has non-alphanumeric characters other than a space
    test('Name has invalid characters', () => {
      let res = reqQuizNameUpdate(userSession, firstQuizId, INVALID_QUIZ_NAME);

      expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
      expect(res.body).toStrictEqual({
        error: ERROR_TYPES.INVALID_QUIZ_NAME,
        message: expect.any(String)
      });

      res = reqQuizNameUpdate(userSession, firstQuizId, INVALID_QUIZ_NAME2);

      expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
      expect(res.body).toStrictEqual({
        error: ERROR_TYPES.INVALID_QUIZ_NAME,
        message: expect.any(String)
      });
    });

    // Test the case that the quizId does not match a quiz which exists
    test('QuizId does not match an existing quiz', () => {
      const res = reqQuizNameUpdate(userSession, NON_EXISTENT_QUIZ_ID, NEW_NAME);

      expect(res.statusCode).toStrictEqual(HTTP_STATUS.FORBIDDEN);
      expect(res.body).toStrictEqual({
        error: ERROR_TYPES.INVALID_QUIZ_ID,
        message: expect.any(String)
      });
    });

    // Test the case that the quizId does not belong to a quiz which the user owns
    test('QuizId does not match the given user session', () => {
      const res = reqQuizNameUpdate(userSession, secondQuizId, NEW_NAME);

      expect(res.statusCode).toStrictEqual(HTTP_STATUS.FORBIDDEN);
      expect(res.body).toStrictEqual({
        error: ERROR_TYPES.INVALID_QUIZ_ID,
        message: expect.any(String)
      });
    });

    // Test the case that a quiz which the user owns already has the name to be updated to
    test('Returns an error because the new name already exists in the quizzes of the owner', () => {
      // Attempt to rename 'Yuva quiz2' to 'Yuva quiz3', which already exists for this user
      const res = reqQuizNameUpdate(secondUserSession, secondQuizId, QUIZ_NAME3);

      expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
      expect(res.body).toStrictEqual({
        error: ERROR_TYPES.DUPLICATE_QUIZ_NAME,
        message: expect.any(String)
      });
    });

    // If the name is less than 3 characters it is invalid
    test('Name too short', () => {
      const res = reqQuizNameUpdate(secondUserSession, secondQuizId, TOO_SHORT_NAME);

      expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
      expect(res.body).toStrictEqual({
        error: ERROR_TYPES.INVALID_QUIZ_NAME,
        message: expect.any(String)
      });
    });

    // If the name is more than 30 characters it is invalid
    test('Name too long', () => {
      const res = reqQuizNameUpdate(secondUserSession, secondQuizId, OVERLY_LONG_NAME);

      expect(res.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
      expect(res.body).toStrictEqual({
        error: ERROR_TYPES.INVALID_QUIZ_NAME,
        message: expect.any(String)
      });
    });
  });
});
