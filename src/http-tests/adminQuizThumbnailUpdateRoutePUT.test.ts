import {
    reqClear,
    reqAuthRegister,
    reqQuizCreate,
    reqQuizThumbnailUpdate,
    reqQuizInfo
} from './wrappers';
import {
  AuthSuccess,
  QuizIdReturn,
  QuizInfo,
  EmptyObject,
  ErrorObject
} from '../interfaces';

// Main user variables
const USER_EMAIL = 'z5476687@unsw.edu.au';
const USER_PASSWORD = 'Iamkimchhoeu123';
const NAME_FIRST = 'Kim';
const NAME_LAST = 'Chhoeu';

// Second user variables
const ALT_EMAIL = 'z5476688@unsw.edu.au'
const ALT_PASSWORD = 'Iamnotkimchhoeu123';
const ALT_NAME_FIRST = 'Idk';
const ALT_NAME_LAST = 'Whothisis';

// Main quiz variables
const QUIZ_NAME = 'Quiz name';
const QUIZ_DESC = 'Description of quiz';

// Test specific variables
const VALID_PNG_URL = 'https://google.com/another/path.png';
const VALID_JPG_URL = 'http://google.com/some/image/path.jpg';
const VALID_JPEG_URL = 'https://google.com/some/image/path.jpeg';

// Invalid thumbnail urls
const INVALID_EXTENSION_URL = 'http://google.com/image.gif';
const INVALID_PROTOCOL_URL = 'ftp://google.com/image.jpg';

// Constants for error cases
const INVALID_SESSION = 'invalid session';
const INVALID_QUIZ_ID = -1;

describe.skip('PUT /v1/admin/quiz/:quizid/thumbnail', () => {
  let session: string;
  let quizId: number;

  // Reset the state of the application before running tests according to spec
  // and set universal session and quizId
  beforeEach(() => {
    reqClear();

    const res = reqAuthRegister(USER_EMAIL, USER_PASSWORD, NAME_FIRST, NAME_LAST);
    const body = res.body as AuthSuccess;
    session = body.session;

    const quizRes = reqQuizCreate(session, QUIZ_NAME, QUIZ_DESC);
    const quizBody = quizRes.body as QuizIdReturn;
    quizId = quizBody.quizId;
  })

  // SUCCESS TEST CASES

  // User successfully updates the thumbnail of their quiz
  test('Valid user successfully updates quiz thumbnail', () => {
    const res = reqQuizThumbnailUpdate(session, quizId, VALID_JPG_URL);

    expect(res.body as EmptyObject).toStrictEqual({});
    expect(res.statusCode).toStrictEqual(200);
  });

  // Time base testing for last edited as per Iteration-2 spec
  test('Thumbnail URL and timeLastEdited time-base tested and are correct', () => {
    // Get present time
    const initialInfoRes = reqQuizInfo(session, quizId);
    const initialTime = (initialInfoRes.body as QuizInfo).timeLastEdited;

    // Perform thumbnail update
    reqQuizThumbnailUpdate(session, quizId, VALID_PNG_URL);

    // Fetch quiz info again
    const updatedInfoRes = reqQuizInfo(session, quizId);
    const updatedInfoBody = updatedInfoRes.body as QuizInfo;

    // Compare timestamps
    expect(updatedInfoBody.thumbnailUrl).toStrictEqual(VALID_PNG_URL);
    expect(updatedInfoBody.timeLastEdited).toBeGreaterThanOrEqual(initialTime);
    expect(updatedInfoRes.statusCode).toStrictEqual(200);
  });

  // ERROR TEST CASES

  // Error handling for invalid user or session
  test('Invalid user/session attempts to update thumbnail url', () => {
    const res = reqQuizThumbnailUpdate(INVALID_SESSION, quizId, VALID_JPG_URL);

    expect(res.body as ErrorObject).toStrictEqual({ 
      error: 'UNAUTHORISED', 
      message: expect.any(String) 
    });
    expect(res.statusCode).toStrictEqual(401);
  });

  // Error handling for thumbnail updating an invalid quizId or non-existent quiz
  test('Valid user attempts to update the thumbnail url of a non existent quiz', () => {
    const res = reqQuizThumbnailUpdate(session, INVALID_QUIZ_ID, VALID_JPG_URL);

    expect(res.body as ErrorObject).toStrictEqual({ 
      error: 'INVALID_QUIZ_ID', 
      message: expect.any(String) 
    });
    expect(res.statusCode).toStrictEqual(403);
  });

  // Error handling for thumbnail updating another quiz that the user did not create
  test('Valid user attempts to update the thumbnail url of a quiz belonging to another user', () => {
    const userRes = reqAuthRegister(ALT_EMAIL, ALT_PASSWORD, ALT_NAME_FIRST, ALT_NAME_LAST);
    const userBody = userRes.body as AuthSuccess;
    const userSession = userBody.session;

    const res = reqQuizThumbnailUpdate(userSession, quizId, VALID_JPG_URL);

    expect(res.body as ErrorObject).toStrictEqual({ 
      error: 'INVALID_QUIZ_ID', 
      message: expect.any(String) 
    });
    expect(res.statusCode).toStrictEqual(403);
  });

  // Error handling for invalud URL extensions
  test('Valid user attempts to update thumbnail with invalid url extension', () => {
    const res = reqQuizThumbnailUpdate(session, quizId, INVALID_EXTENSION_URL);

    expect(res.body as ErrorObject).toStrictEqual(
      { error: 'INVALID_THUMBNAIL', 
        message: expect.any(String) 
      });
    expect(res.statusCode).toStrictEqual(400);
  });

  // Error handling for invalid protocols
  test('Valid user attempts to update thumbnailUrl that does not start with http:// or https://', () => {
    const res = reqQuizThumbnailUpdate(session, quizId, INVALID_PROTOCOL_URL);

    expect(res.body as ErrorObject).toStrictEqual({ 
      error: 'INVALID_THUMBNAIL', 
      message: expect.any(String) 
    });
    expect(res.statusCode).toStrictEqual(400);
  });
});