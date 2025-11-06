import {
  reqAuthRegister,
  reqQuizCreate,
  reqQuizDescriptionUpdate,
  reqQuizInfo,
  reqClear,
} from './wrappers';
import { AuthSuccess, ErrorObject, QuizIdReturn, QuizInfo } from '../interfaces';
import { HTTP_STATUS, ERROR_TYPES } from '../constants';

// Reusable variables for test data
// User A's details for registration and ownership tests
const USER_A = {
  email: 'john.doe@email.com',
  password: 'iMaPassword1',
  nameFirst: 'John',
  nameLast: 'Doe',
};

// User B's details for testing ownership permissions
const USER_B = {
  email: 'jane.doe@email.com',
  password: 'iMaPassword2',
  nameFirst: 'Jane',
  nameLast: 'Doe',
};

// Initial quiz data to be used in the beforeEach setup
const INITIAL_QUIZ = {
  name: 'QuizA',
  description: 'This is a quiz...'
};

// Various description strings for testing different scenarios
const NEW_VALID_DESCRIPTION = 'This is a new description...';
const EMPTY_DESCRIPTION = '';
const GENERIC_DESCRIPTION = 'I am a description.';
const VALID_LONG_DESCRIPTION = 'a'.repeat(100); // Boundary case: valid length
const INVALID_LONG_DESCRIPTION = 'a'.repeat(101); // Boundary case: invalid length

// Test cases for PUT /v1/admin/quiz/:quizid/description
describe('PUT /v1/admin/quiz/:quizid/description', () => {
  // State variables to hold the user session and quiz ID created in beforeEach
  let session: string;
  let quizId: number;

  // Reset the state of the application before each test
  beforeEach(() => {
    reqClear();
    // Register a new user using the reusable variables
    const userRes = reqAuthRegister(
      USER_A.email,
      USER_A.password,
      USER_A.nameFirst,
      USER_A.nameLast
    );
    const userBody = userRes.body as AuthSuccess;
    session = userBody.session;

    // User creates a new quiz
    const quizRes = reqQuizCreate(session, INITIAL_QUIZ.name, INITIAL_QUIZ.description);
    const quizBody = quizRes.body as QuizIdReturn;
    quizId = quizBody.quizId;
  });

  // Grouping for successful update scenarios
  describe('Success Case Tests', () => {
    // Basic case: Registered user creates quiz & updates description
    test('Successfully updates a quiz description', () => {
      const initialInfoRes = reqQuizInfo(session, quizId);
      const initialInfoBody = initialInfoRes.body as QuizInfo;
      // Get the initial timestamp before making changes
      const initialTime = initialInfoBody.timeLastEdited;

      // Update with a new description
      const result = reqQuizDescriptionUpdate(session, quizId, NEW_VALID_DESCRIPTION);

      // Result should have a 200 status code and an empty object body on success
      expect(result.statusCode).toBe(HTTP_STATUS.OK);
      expect(result.body).toStrictEqual({});

      // Verify the new updated data by fetching it again
      const updatedInfoRes = reqQuizInfo(session, quizId);
      const updatedInfoBody = updatedInfoRes.body as QuizInfo;
      expect(updatedInfoBody.description).toBe(NEW_VALID_DESCRIPTION);
      expect(updatedInfoBody.timeLastEdited).toBeGreaterThanOrEqual(initialTime);
    });

    // Updates quiz description to an empty string
    test('Successfully updates quiz with an empty description', () => {
      const initialTime = (reqQuizInfo(session, quizId).body as QuizInfo).timeLastEdited;

      // Update with an empty description
      const result = reqQuizDescriptionUpdate(session, quizId, EMPTY_DESCRIPTION);

      // Result should have a 200 status code and an empty object body on success
      expect(result.statusCode).toBe(HTTP_STATUS.OK);
      expect(result.body).toStrictEqual({});

      // Verify the new updated data
      const updatedInfoRes = reqQuizInfo(session, quizId);
      const updatedInfoBody = updatedInfoRes.body as QuizInfo;
      expect(updatedInfoBody.description).toBe(EMPTY_DESCRIPTION);
      expect(updatedInfoBody.timeLastEdited).toBeGreaterThanOrEqual(initialTime);
    });

    // Valid edge case: description is exactly 100 characters
    test('Successfully updates description with exactly 100 characters', () => {
      const result = reqQuizDescriptionUpdate(session, quizId, VALID_LONG_DESCRIPTION);

      // On success, the 100-character description should pass and return status 200 and {}
      expect(result.statusCode).toBe(HTTP_STATUS.OK);
      expect(result.body).toStrictEqual({});
    });
  });

  // Grouping for failure scenarios
  describe('Error Case Tests', () => {
    // Missing session header should return UNAUTHORISED
    test('Returns UNAUTHORISED when session header is missing', () => {
      const response = reqQuizDescriptionUpdate('', quizId, GENERIC_DESCRIPTION);
      expect(response.statusCode).toBe(HTTP_STATUS.UNAUTHORISED);
      expect(response.body).toStrictEqual({
        error: ERROR_TYPES.UNAUTHORISED,
        message: expect.any(String),
      });
    });

    // UNAUTHORISED: Updating quiz description with invalid session
    test('Returns a 401 UNAUTHORISED error for a non-existent session', () => {
      // Random non-existent session
      const invalidSession = 'abc';

      // Attempt to update description with an invalid user session
      const result = reqQuizDescriptionUpdate(invalidSession, quizId, GENERIC_DESCRIPTION);

      // Check if it returns a 401 UNAUTHORISED error
      expect(result.statusCode).toBe(HTTP_STATUS.UNAUTHORISED);
      expect((result.body as ErrorObject).error).toBe(ERROR_TYPES.UNAUTHORISED);
    });

    // INVALID_QUIZ_ID: Updating a quiz with invalid quizId
    test('Returns a 403 FORBIDDEN error for a non-existent quizId', () => {
      // Latest quizId + 1 is guaranteed to be an invalid/non-existent ID
      const invalidQuizId = quizId + 1;

      // Attempt to update description with an invalid quiz ID
      const result = reqQuizDescriptionUpdate(session, invalidQuizId, GENERIC_DESCRIPTION);

      // Check if it returns a 403 FORBIDDEN error (valid user, invalid resource access)
      expect(result.statusCode).toBe(HTTP_STATUS.FORBIDDEN);
      expect((result.body as ErrorObject).error).toBe(ERROR_TYPES.INVALID_QUIZ_ID);
    });

    // INVALID_QUIZ_ID: User B updates User A's quiz
    test('Returns a 403 FORBIDDEN error when USER_B updates description of USER_A\'s quiz', () => {
      // Register a new, second user
      const registeredUserBRes = reqAuthRegister(
        USER_B.email,
        USER_B.password,
        USER_B.nameFirst,
        USER_B.nameLast
      );
      const userBSession = (registeredUserBRes.body as AuthSuccess).session;

      // User B attempts to update the description of User A's quiz
      const result = reqQuizDescriptionUpdate(userBSession, quizId, GENERIC_DESCRIPTION);

      // Check if it returns a 403 FORBIDDEN error due to ownership mismatch
      expect(result.statusCode).toBe(HTTP_STATUS.FORBIDDEN);
      expect((result.body as ErrorObject).error).toBe(ERROR_TYPES.INVALID_QUIZ_ID);
    });

    // INVALID_DESCRIPTION: User updates quiz with description over 100 characters long
    test('Returns a 400 BAD REQUEST error when updating with description over 100 characters long', () => {
      // Attempt to update with a description that is too long
      const result = reqQuizDescriptionUpdate(session, quizId, INVALID_LONG_DESCRIPTION);

      // Should return a 400 BAD REQUEST error
      expect(result.statusCode).toBe(HTTP_STATUS.BAD_REQUEST);
      expect((result.body as ErrorObject).error).toBe(ERROR_TYPES.INVALID_DESCRIPTION);
    });

    // UNAUTHORISED: Updating quiz description after running clear()
    test('Returns a 401 UNAUTHORISED error when updating description after running clear()', () => {
      // Run clear() to invalidate all data and sessions
      reqClear();

      // Attempt to update with previously correct but now invalid session and IDs
      const result = reqQuizDescriptionUpdate(session, quizId, GENERIC_DESCRIPTION);

      // Should return a 401 UNAUTHORISED error as the user session is no longer valid
      expect(result.statusCode).toBe(HTTP_STATUS.UNAUTHORISED);
      expect((result.body as ErrorObject).error).toBe(ERROR_TYPES.UNAUTHORISED);
    });
  });
});
