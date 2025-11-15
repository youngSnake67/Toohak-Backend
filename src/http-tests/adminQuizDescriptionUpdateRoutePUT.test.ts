import {
  reqAuthRegister,
  reqQuizCreate,
  reqQuizDescriptionUpdate,
  reqQuizInfo,
  reqClear,
} from './wrappers';
import { AuthSuccess, ErrorObject, QuizIdReturn, QuizInfo } from '../interfaces';
import { HTTP_STATUS, ERROR_TYPES } from '../constants';

// Test constants
const USER_A = {
  email: 'john.doe@email.com',
  password: 'iMaPassword1',
  nameFirst: 'John',
  nameLast: 'Doe',
};

const USER_B = {
  email: 'jane.doe@email.com',
  password: 'iMaPassword2',
  nameFirst: 'Jane',
  nameLast: 'Doe',
};

const INITIAL_QUIZ = {
  name: 'QuizA',
  description: 'This is a quiz...'
};

const NEW_VALID_DESCRIPTION = 'This is a new description...';
const EMPTY_DESCRIPTION = '';
const GENERIC_DESCRIPTION = 'I am a description.';
const VALID_LONG_DESCRIPTION = 'a'.repeat(100);
const INVALID_LONG_DESCRIPTION = 'a'.repeat(101);
const INVALID_SESSION = 'abc';
const INVALID_QUIZ_ID = -1;

describe('PUT /v1/admin/quiz/:quizid/description', () => {
  // Define universal variables
  let session: string;
  let quizId: number;

  beforeEach(() => {
    // Reset the state of the application before each test
    reqClear();

    // Register a new user
    const userRes = reqAuthRegister(USER_A.email, USER_A.password, USER_A.nameFirst, USER_A.nameLast);
    const userBody = userRes.body as AuthSuccess;
    session = userBody.session;

    // Create a quiz
    const quizRes = reqQuizCreate(session, INITIAL_QUIZ.name, INITIAL_QUIZ.description);
    const quizBody = quizRes.body as QuizIdReturn;
    quizId = quizBody.quizId;
  });

  describe('Success Case Tests', () => {
    test('Successfully updates a quiz description', () => {
      // Fetch quiz info
      const initialInfoRes = reqQuizInfo(session, quizId);
      const initialInfoBody = initialInfoRes.body as QuizInfo;

      // Get the initial timestamp before making changes
      const initialTime = initialInfoBody.timeLastEdited;

      // Update with a new description
      const result = reqQuizDescriptionUpdate(session, quizId, NEW_VALID_DESCRIPTION);

      expect(result.statusCode).toStrictEqual(HTTP_STATUS.OK);
      expect(result.body).toStrictEqual({});

      // Verify the new updated data by fetching it again
      const updatedInfoRes = reqQuizInfo(session, quizId);
      const updatedInfoBody = updatedInfoRes.body as QuizInfo;

      expect(updatedInfoBody.description).toStrictEqual(NEW_VALID_DESCRIPTION);
      expect(updatedInfoBody.timeLastEdited).toBeGreaterThanOrEqual(initialTime);
    });

    test('Successfully updates quiz with an empty description', () => {
      // Fetch initial time for quiz
      const initialTime = (reqQuizInfo(session, quizId).body as QuizInfo).timeLastEdited;

      // Update with an empty description
      const result = reqQuizDescriptionUpdate(session, quizId, EMPTY_DESCRIPTION);

      expect(result.statusCode).toStrictEqual(HTTP_STATUS.OK);
      expect(result.body).toStrictEqual({});

      // Verify the new updated data
      const updatedInfoRes = reqQuizInfo(session, quizId);
      const updatedInfoBody = updatedInfoRes.body as QuizInfo;

      expect(updatedInfoBody.description).toStrictEqual(EMPTY_DESCRIPTION);
      expect(updatedInfoBody.timeLastEdited).toBeGreaterThanOrEqual(initialTime);
    });

    test('Successfully updates description with exactly 100 characters', () => {
      const result = reqQuizDescriptionUpdate(session, quizId, VALID_LONG_DESCRIPTION);

      expect(result.statusCode).toStrictEqual(HTTP_STATUS.OK);
      expect(result.body).toStrictEqual({});
    });
  });

  describe('Error Case Tests', () => {
    test('Returns UNAUTHORISED when session header is missing', () => {
      const response = reqQuizDescriptionUpdate('', quizId, GENERIC_DESCRIPTION);

      expect(response.statusCode).toStrictEqual(HTTP_STATUS.UNAUTHORISED);
      expect(response.body).toStrictEqual({
        error: ERROR_TYPES.UNAUTHORISED,
        message: expect.any(String),
      });
    });

    test('Returns a 401 UNAUTHORISED error for a non-existent session', () => {
      // Random non-existent session
      const invalidSession = INVALID_SESSION;

      // Attempt to update description with an invalid user session
      const result = reqQuizDescriptionUpdate(invalidSession, quizId, GENERIC_DESCRIPTION);

      expect(result.statusCode).toStrictEqual(HTTP_STATUS.UNAUTHORISED);
      expect((result.body as ErrorObject).error).toStrictEqual(ERROR_TYPES.UNAUTHORISED);
    });

    test('Returns a 403 FORBIDDEN error for a non-existent quizId', () => {
      const result = reqQuizDescriptionUpdate(session, INVALID_QUIZ_ID, GENERIC_DESCRIPTION);

      expect(result.statusCode).toStrictEqual(HTTP_STATUS.FORBIDDEN);
      expect((result.body as ErrorObject).error).toStrictEqual(ERROR_TYPES.INVALID_QUIZ_ID);
    });

    test('Returns a 403 FORBIDDEN error when USER_B updates description of USER_A\'s quiz', () => {
      // Register a new, second user
      const registeredUserBRes = reqAuthRegister(USER_B.email, USER_B.password, USER_B.nameFirst, USER_B.nameLast);
      const userBSession = (registeredUserBRes.body as AuthSuccess).session;

      // User B attempts to update the description of User A's quiz
      const result = reqQuizDescriptionUpdate(userBSession, quizId, GENERIC_DESCRIPTION);

      expect(result.statusCode).toStrictEqual(HTTP_STATUS.FORBIDDEN);
      expect((result.body as ErrorObject).error).toStrictEqual(ERROR_TYPES.INVALID_QUIZ_ID);
    });

    test('Returns a 400 BAD REQUEST error when updating with description over 100 characters long', () => {
      const result = reqQuizDescriptionUpdate(session, quizId, INVALID_LONG_DESCRIPTION);

      expect(result.statusCode).toStrictEqual(HTTP_STATUS.BAD_REQUEST);
      expect((result.body as ErrorObject).error).toStrictEqual(ERROR_TYPES.INVALID_DESCRIPTION);
    });

    test('Returns a 401 UNAUTHORISED error when updating description after running clear()', () => {
      // Clear application again to remove logged in session
      reqClear();

      // Attempt to update with previously correct but now invalid session and IDs
      const result = reqQuizDescriptionUpdate(session, quizId, GENERIC_DESCRIPTION);

      expect(result.statusCode).toStrictEqual(HTTP_STATUS.UNAUTHORISED);
      expect((result.body as ErrorObject).error).toStrictEqual(ERROR_TYPES.UNAUTHORISED);
    });
  });
});
