import express, { json, Request, Response, NextFunction } from 'express';
import { echo } from './newecho';
import morgan from 'morgan';
import config from './config.json';
import cors from 'cors';
import YAML from 'yaml';
import sui from 'swagger-ui-express';
import fs from 'fs';
import path from 'path';
import process from 'process';
import { clear } from './other';
import { ToohakError } from './toohakError';
import { ErrorObject } from './interfaces';
import { adminAuthLogin, adminAuthLogout, adminAuthRegister, adminUserDetails, adminUserDetailsUpdate, adminUserPasswordUpdate } from './auth';
import { ERROR_TYPES, ERROR_MESSAGES, HTTP_STATUS, ROUTES, HEADERS } from './constants';
import { adminQuizInfo, adminQuizDescriptionUpdate, adminQuizCreate, adminQuizRemove, adminQuizList, adminQuizNameUpdate, adminQuizQuestionCreate, adminQuizThumbnailUpdate, adminQuizQuestionUpdate, adminQuizQuestionRemove } from './quiz';
import { hasError } from './helpers';
import { getUserIdFromSession } from './sessions';

// Set up web app
const app = express();

// Use middleware that allows us to access the JSON body of requests
app.use(json());
// Use middleware that allows for access from other domains
app.use(cors());
// for logging errors (print to terminal)
app.use(morgan('dev'));

// for producing the docs that define the API
const file = fs.readFileSync(path.join(process.cwd(), 'swagger.yaml'), 'utf8');
app.get('/', (req: Request, res: Response) => res.redirect('/docs'));
app.use(
  '/docs',
  sui.serve,
  sui.setup(YAML.parse(file),
    { swaggerOptions: { docExpansion: config.expandDocs ? 'full' : 'list' } }
  ));

const PORT: number = parseInt(process.env.PORT || config.port);
const HOST: string = process.env.IP || '127.0.0.1';

// ====================================================================
//  ================= WORK IS DONE BELOW THIS LINE ===================
// ====================================================================

// Example get request
app.get(ROUTES.ECHO, (req: Request, res: Response) => {
  const result = echo(req.query.echo as string);

  if (hasError(result) && result.error === ERROR_TYPES.INVALID_ECHO) {
    return res.status(HTTP_STATUS.BAD_REQUEST).json(result);
  }

  return res.json(result);
});

/*
 * Route: POST /v1/admin/auth/logout
 * Description: Logs out the currently logged-in user by invalidating their session token.
 */
app.post(ROUTES.ADMIN.AUTH.LOGOUT, (req: Request, res: Response) => {
  const session = req.header(HEADERS.SESSION);

  // Handle when session is empty or invalid in header
  if (!session || !getUserIdFromSession(session)) {
    return res.status(HTTP_STATUS.UNAUTHORISED).json({
      error: ERROR_TYPES.UNAUTHORISED,
      message: ERROR_MESSAGES.SESSION_INVALID
    });
  }

  // Log out user using adminAuthLogout
  const result = adminAuthLogout(session);

  // success case
  return res.status(HTTP_STATUS.OK).json(result);
});

/*
 * Route: DELETE /v1/admin/quiz/:quizid/question/:questionid
 * Description: Deletes a question from the given quiz owned by the logged-in user.
 */
app.delete(ROUTES.ADMIN.QUIZ.QUESTION.BY_ID, (req: Request, res: Response) => {
  const session = req.header(HEADERS.SESSION);
  if (!session) {
    return res.status(HTTP_STATUS.UNAUTHORISED).json({
      error: ERROR_TYPES.UNAUTHORISED,
      message: ERROR_MESSAGES.SESSION_INVALID
    });
  }

  // obtain the userId from the session
  const userId = getUserIdFromSession(session);

  if (userId === null) {
    // an invalid session is a 401 error
    return res.status(HTTP_STATUS.UNAUTHORISED).json({
      error: ERROR_TYPES.UNAUTHORISED,
      message: ERROR_MESSAGES.SESSION_INVALID
    });
  };

  const quizId = parseInt(req.params.quizid);
  const questionId = parseInt(req.params.questionid);

  // call adminQuizQuestionRemove
  const result = adminQuizQuestionRemove(userId, quizId, questionId);

  if (hasError(result)) {
    if (result.error === ERROR_TYPES.INVALID_QUIZ_ID) {
      return res.status(HTTP_STATUS.FORBIDDEN).json(result);
    }
    return res.status(HTTP_STATUS.BAD_REQUEST).json(result);
  }

  // return success status
  return res.status(HTTP_STATUS.OK).json(result);
});

/*
 * Route: GET /v1/admin/quiz/list
 * Description: Obtains a list of quizzes which the given user owns.
 */
app.get(ROUTES.ADMIN.QUIZ.LIST, (req: Request, res: Response) => {
  const session = req.header(HEADERS.SESSION);
  if (!session) {
    return res.status(HTTP_STATUS.UNAUTHORISED).json({
      error: ERROR_TYPES.UNAUTHORISED,
      message: ERROR_MESSAGES.SESSION_INVALID
    });
  }

  // obtain the userId from the session
  const userId = getUserIdFromSession(session);

  if (userId === null) {
    // an invalid session is a 401 error
    return res.status(HTTP_STATUS.UNAUTHORISED).json({
      error: ERROR_TYPES.UNAUTHORISED,
      message: ERROR_MESSAGES.SESSION_INVALID
    });
  };

  // call adminQuizList
  const result = adminQuizList(userId);

  // return success status
  return res.status(HTTP_STATUS.OK).json(result);
});

/*
 * Route: PUT /v1/admin/quiz/:quizid/name
 * Description: Updates the name of a given quiz owned by the logged-in user.
 */
app.put(ROUTES.ADMIN.QUIZ.NAME, (req: Request, res: Response) => {
  const session = req.header(HEADERS.SESSION);
  if (!session) {
    return res.status(HTTP_STATUS.UNAUTHORISED).json({
      error: ERROR_TYPES.UNAUTHORISED,
      message: ERROR_MESSAGES.SESSION_INVALID
    });
  }

  // obtain the userId from the session
  const userId = getUserIdFromSession(session);

  if (userId === null) {
    // an invalid session is a 401 error
    return res.status(HTTP_STATUS.UNAUTHORISED).json({
      error: ERROR_TYPES.UNAUTHORISED,
      message: ERROR_MESSAGES.SESSION_INVALID
    });
  };

  // call adminQuizNameUpdate
  const { name } = req.body;
  const quizId = parseInt(req.params.quizid);
  const result = adminQuizNameUpdate(userId, quizId, name);

  // if it results in an error return the appropriate error code
  if (hasError(result)) {
    if (result.error === ERROR_TYPES.INVALID_QUIZ_ID) {
      return res.status(HTTP_STATUS.FORBIDDEN).json(result);
    }
    return res.status(HTTP_STATUS.BAD_REQUEST).json(result);
  }

  // return success status
  return res.status(HTTP_STATUS.OK).json(result);
});

/*
 * Route: PUT /v1/admin/user/details
 * Description: Updates the users details given a change in either or all of new, email, FirstName, LastName,
 * Given their session
 */
app.put(ROUTES.ADMIN.USER.DETAILS, (req: Request, res: Response) => {
  const session = req.header(HEADERS.SESSION);

  // Handle when session is empty or invalid in header
  if (!session || !getUserIdFromSession(session)) {
    return res.status(HTTP_STATUS.UNAUTHORISED).json({
      error: ERROR_TYPES.UNAUTHORISED,
      message: ERROR_MESSAGES.SESSION_INVALID
    });
  }

  // get the userId connected to the the session
  const userId = getUserIdFromSession(session)!;

  // get details from body being passed in
  const { email, nameFirst, nameLast } = req.body;

  // change the user details by using the adminUserDetailsUpdate

  const result = adminUserDetailsUpdate(userId, email, nameFirst, nameLast);

  if (hasError(result)) {
    return res.status(HTTP_STATUS.BAD_REQUEST).json(result);
  } else {
    return res.status(HTTP_STATUS.OK).json(result);
  }
});

/*
 * Route: DELETE /v1/admin/quiz/:quizid
 * Description: deletes a quiz from a given user's set of quizzes.
 */
app.delete(ROUTES.ADMIN.QUIZ.BY_ID, (req: Request, res: Response) => {
  const session = req.header(HEADERS.SESSION);
  if (!session) {
    return res.status(HTTP_STATUS.UNAUTHORISED).json({
      error: ERROR_TYPES.UNAUTHORISED,
      message: ERROR_MESSAGES.SESSION_INVALID
    });
  }

  // obtain the userId from the session
  const userId = getUserIdFromSession(session);

  if (userId === null) {
    // an invalid session is a 401 error
    return res.status(HTTP_STATUS.UNAUTHORISED).json({
      error: ERROR_TYPES.UNAUTHORISED,
      message: ERROR_MESSAGES.SESSION_INVALID
    });
  }

  // convert the parameter quizId to an integer
  const quizId = parseInt(req.params.quizid);

  // call adminQuizRemove
  const result = adminQuizRemove(userId, quizId);

  // if there is an input issue such as invalid quizId
  if (hasError(result)) {
    if (result.error === ERROR_TYPES.INVALID_QUIZ_ID) {
      return res.status(HTTP_STATUS.FORBIDDEN).json(result);
    }
    return res.status(HTTP_STATUS.BAD_REQUEST).json(result);
  }

  // return success status
  return res.status(HTTP_STATUS.OK).json(result);
});

/*
 * Route: DELETE /v1/clear
 * Description: Resets the application state and returns an empty object.
 */
app.delete(ROUTES.CLEAR, (req: Request, res: Response) => {
  // call clear
  const result = clear();

  // clear has no error and error code so not needed for this route

  // return status code and object
  return res.status(HTTP_STATUS.OK).json(result);
});

/*
 * Route: POST /v1/admin/auth/register
 * Description: Registers a new admin user and returns a session token or an error.
 */
app.post(ROUTES.ADMIN.AUTH.REGISTER, (req: Request, res: Response) => {
  const { email, password, nameFirst, nameLast } = req.body;
  const result = adminAuthRegister(email, password, nameFirst, nameLast);

  if (hasError(result)) {
    return res.status(HTTP_STATUS.BAD_REQUEST).json(result as ErrorObject);
  }

  return res.status(HTTP_STATUS.OK).json({ session: result.session });
});

/*
 * Route: POST /v1/admin/auth/login
 * Description: Authenticates an admin user and returns a session token if details are correct.
 */
app.post(ROUTES.ADMIN.AUTH.LOGIN, (req: Request, res: Response) => {
  // get email field and password from the request body
  const { email, password } = req.body;

  const result = adminAuthLogin(email, password);

  // error case (400 error)
  if (hasError(result)) {
    return res.status(HTTP_STATUS.BAD_REQUEST).json(result);
  } else {
    // success case (200 status code)
    return res.status(HTTP_STATUS.OK).json(result);
  }
});

/*
 * Route: GET /v1/admin/quiz/:quizid
 * Description: Retrieves detailed info for a quiz by ID, requiring a valid admin session.
 */
app.get(ROUTES.ADMIN.QUIZ.BY_ID, (req: Request, res: Response) => {
  const session = req.header(HEADERS.SESSION);
  const quizId = Number(req.params.quizid);

  // Check for missing or invalid session
  if (!session || !getUserIdFromSession(session)) {
    return res.status(HTTP_STATUS.UNAUTHORISED).json({
      error: ERROR_TYPES.UNAUTHORISED,
      message: ERROR_MESSAGES.SESSION_INVALID
    });
  }

  const userId = getUserIdFromSession(session)!;

  // Call adminQuizInfo from quiz.ts
  const quizInfo = adminQuizInfo(userId, quizId);

  if (hasError(quizInfo)) {
    // 403 if invalid quiz or belongs to another user
    if (quizInfo.error === ERROR_TYPES.INVALID_QUIZ_ID) {
      return res.status(HTTP_STATUS.FORBIDDEN).json(quizInfo);
    }
    return res.status(HTTP_STATUS.BAD_REQUEST).json(quizInfo);
  }

  // Success
  return res.status(HTTP_STATUS.OK).json(quizInfo);
});

/*
 * Route: POST /v1/admin/quiz
 * Description: Creates a quiz for the logged-in user and returns the quiz ID or an error object.
 */
app.post(ROUTES.ADMIN.QUIZ.BASE, (req: Request, res: Response) => {
  // Set variables based on given request
  const session = req.header(HEADERS.SESSION);
  const { name, description } = req.body;

  // Check for missing or invalid session
  if (!session || !getUserIdFromSession(session)) {
    return res.status(HTTP_STATUS.UNAUTHORISED).json({
      error: ERROR_TYPES.UNAUTHORISED,
      message: ERROR_MESSAGES.SESSION_INVALID
    });
  }

  // Get userId parameter using session
  const userId = getUserIdFromSession(session) as number;

  // Call adminQuizCreate for main functionality
  const quizCreate = adminQuizCreate(userId, name, description);

  // Error handling if updatePassword fails
  if (hasError(quizCreate)) {
    return res.status(HTTP_STATUS.BAD_REQUEST).json(quizCreate);
  }

  // Success case
  return res.status(HTTP_STATUS.OK).json(quizCreate);
});

/*
 * Route: PUT /v1/admin/user/password
 * Description: Updates a user's password given a session ID, old password, and new password.
 */
app.put(ROUTES.ADMIN.USER.PASSWORD, (req: Request, res: Response) => {
  // Set variables based on given request
  const session = req.header(HEADERS.SESSION);
  const { oldPassword, newPassword } = req.body;

  // Check for missing or invalid session
  if (!session || !getUserIdFromSession(session)) {
    return res.status(HTTP_STATUS.UNAUTHORISED).json({
      error: ERROR_TYPES.UNAUTHORISED,
      message: ERROR_MESSAGES.SESSION_INVALID
    });
  }

  // Get userId parameter using session
  const userId = getUserIdFromSession(session) as number;

  // Call adminUserPasswordUpdate for main functionality
  const updatePassword = adminUserPasswordUpdate(userId, oldPassword, newPassword);

  // Error handling if updatePassword fails
  if (hasError(updatePassword)) {
    return res.status(HTTP_STATUS.BAD_REQUEST).json(updatePassword);
  }

  // Success case
  return res.status(HTTP_STATUS.OK).json(updatePassword);
});

/*
 * Route: GET /v1/admin/user/details
 * Description: Get the details of the currently logged-in admin user.
 */
app.get(ROUTES.ADMIN.USER.DETAILS, (req: Request, res: Response) => {
  const session = req.header(HEADERS.SESSION);
  if (!session) {
    // Handle the case where the header is missing
    return res.status(HTTP_STATUS.UNAUTHORISED).json({
      error: ERROR_TYPES.UNAUTHORISED,
      message: ERROR_MESSAGES.SESSION_INVALID
    });
  }

  // Authenticate the session to get the user ID
  const userId = getUserIdFromSession(session);

  // Handle authentication failure
  if (userId === null) {
    // An invalid session is a 401 Unauthorised error
    return res.status(HTTP_STATUS.UNAUTHORISED).json({
      error: ERROR_TYPES.UNAUTHORISED,
      message: ERROR_MESSAGES.SESSION_INVALID
    });
  }

  // Call the logic function with the validated user ID
  const result = adminUserDetails(userId);

  // Check if the logic function returned an error (e.g., user not found)
  if (hasError(result)) {
    return res.status(HTTP_STATUS.UNAUTHORISED).json(result);
  }

  // If successful, return a 200 OK status with the user details
  return res.status(HTTP_STATUS.OK).json(result);
});

/*
 * Route: PUT /v1/admin/quiz/:quizid/description
 * Description: Update the description of a specific quiz owned by the logged-in user.
 */
app.put(ROUTES.ADMIN.QUIZ.DESCRIPTION, (req: Request, res: Response) => {
  const session = req.header(HEADERS.SESSION);
  if (!session) {
    // Handle the case where the header is missing
    return res.status(HTTP_STATUS.UNAUTHORISED).json({
      error: ERROR_TYPES.UNAUTHORISED,
      message: ERROR_MESSAGES.SESSION_INVALID
    });
  }

  // Authenticate the session to get the user ID
  const userId = getUserIdFromSession(session);

  // Handle authentication failure
  if (userId === null) {
    // An invalid session is a 401 Unauthorised error
    return res.status(HTTP_STATUS.UNAUTHORISED).json({
      error: ERROR_TYPES.UNAUTHORISED,
      message: ERROR_MESSAGES.SESSION_INVALID
    });
  }

  // Parse the quizId (string) to a number
  const quizId = parseInt(req.params.quizid);
  const { description } = req.body;

  // Call to update the description
  const result = adminQuizDescriptionUpdate(userId, quizId, description);

  // Handle error checking
  if (hasError(result)) {
    // Handle specific errors with their corresponding status codes as per the spec
    if (result.error === ERROR_TYPES.INVALID_QUIZ_ID) {
      // 403 Forbidden: User is authenticated but not authorised for this specific quiz
      return res.status(HTTP_STATUS.FORBIDDEN).json(result);
    } else if (result.error === ERROR_TYPES.INVALID_DESCRIPTION) {
      // 400 Bad Request: The user's input data was invalid
      return res.status(HTTP_STATUS.BAD_REQUEST).json(result);
    }
  }

  // If successful, return a 200 OK status with the result (an empty object)
  return res.status(HTTP_STATUS.OK).json(result);
});

/*
 * Route: PUT /v1/admin/quiz/:quizid/thumbnail
 * Description: Updates a quiz's thumbnail given a session token, quiz ID, and new thumbnail URL.
 */
app.put(ROUTES.ADMIN.QUIZ.THUMBNAIL, (req: Request, res: Response) => {
  // Set variables based on given request
  const session = req.header(HEADERS.SESSION);
  const quizId = parseInt(req.params.quizid);
  const { thumbnailUrl } = req.body;

  // Check for missing or invalid session
  if (!session || !getUserIdFromSession(session)) {
    return res.status(HTTP_STATUS.UNAUTHORISED).json({
      error: ERROR_TYPES.UNAUTHORISED,
      message: ERROR_MESSAGES.SESSION_INVALID
    });
  }

  // Get userId parameter using session
  const userId = getUserIdFromSession(session) as number;

  // Call adminQuizThumbnailUpdate main functionality
  const thumbnailUpdate = adminQuizThumbnailUpdate(userId, quizId, thumbnailUrl);

  if (hasError(thumbnailUpdate)) {
    if (thumbnailUpdate.error === ERROR_TYPES.INVALID_QUIZ_ID) {
      return res.status(HTTP_STATUS.FORBIDDEN).json(thumbnailUpdate);
    }
    return res.status(HTTP_STATUS.BAD_REQUEST).json(thumbnailUpdate);
  }

  return res.status(HTTP_STATUS.OK).json(thumbnailUpdate);
});

/*
 * Route: POST /v1/admin/quiz/:quizid/question
 * Description: Creates a new question for a specified quiz owned by the logged-in user.
 */
app.post(ROUTES.ADMIN.QUIZ.QUESTION.CREATE, (req: Request, res: Response) => {
  // Authenticate user via session header
  const session = req.header(HEADERS.SESSION);
  if (!session) {
    return res.status(HTTP_STATUS.UNAUTHORISED).json({ error: ERROR_TYPES.UNAUTHORISED, message: ERROR_MESSAGES.SESSION_INVALID });
  }

  const userId = getUserIdFromSession(session);
  if (userId === null) {
    return res.status(HTTP_STATUS.UNAUTHORISED).json({ error: ERROR_TYPES.UNAUTHORISED, message: ERROR_MESSAGES.SESSION_INVALID });
  }

  // Extract parameters from the request path and body
  const quizId = parseInt(req.params.quizid);
  const { questionBody } = req.body;

  // Call the core logic function
  const result = adminQuizQuestionCreate(userId, quizId, questionBody);

  // Error handling
  if (hasError(result)) {
    // 403 Forbidden: User is authenticated but not authorised for this specific quiz
    if (result.error === ERROR_TYPES.INVALID_QUIZ_ID) {
      return res.status(HTTP_STATUS.FORBIDDEN).json(result);
    }
    // 400 Bad Request: The user's input data was invalid
    // This covers INVALID_QUESTION, INVALID_ANSWERS, INVALID_TIMELIMIT, INVALID_THUMBNAIL
    return res.status(HTTP_STATUS.BAD_REQUEST).json(result);
  }

  // Success: return a 200 OK status with the new question's ID
  return res.status(HTTP_STATUS.OK).json(result);
});

/*
 * Route: PUT /v1/admin/quiz/:quizid/question/:questionid
 * Description: Updates an existing question in a given quiz owned by the logged-in user.
 * Also updates the quiz's last edited time and randomises answer colours.
 */
app.put(ROUTES.ADMIN.QUIZ.QUESTION.BY_ID, (req: Request, res: Response) => {
  const session = req.header(HEADERS.SESSION);
  if (!session) {
    return res.status(HTTP_STATUS.UNAUTHORISED).json({ error: ERROR_TYPES.UNAUTHORISED, message: ERROR_MESSAGES.SESSION_INVALID });
  }

  const userId = getUserIdFromSession(session);
  if (userId === null) {
    return res.status(HTTP_STATUS.UNAUTHORISED).json({ error: ERROR_TYPES.UNAUTHORISED, message: ERROR_MESSAGES.SESSION_INVALID });
  }

  const quizId = parseInt(req.params.quizid);
  const questionId = parseInt(req.params.questionid);
  const { questionBody } = req.body;

  const result = adminQuizQuestionUpdate(userId, quizId, questionId, questionBody);

  if (hasError(result)) {
    if (result.error === ERROR_TYPES.INVALID_QUIZ_ID) {
      return res.status(HTTP_STATUS.FORBIDDEN).json(result);
    }
    return res.status(HTTP_STATUS.BAD_REQUEST).json(result);
  }

  return res.status(HTTP_STATUS.OK).json(result);
});

// ====================================================================
//  ================= WORK IS DONE ABOVE THIS LINE ===================
// ====================================================================

app.use((req: Request, res: Response) => {
  const message = `
  // Route not found - This could be because:
      0. You have defined routes below (not above) this middleware in server.ts
      1. You have not implemented the route ${req.method} ${req.path}
      2. There is a typo in either your test or server, e.g. /posts/list in one
         and, incorrectly, /post/list in the other
      3. You are using 'npm start' (instead of 'npm run dev') to start your server and
         have forgotten to manually restart to load the new changes
      4. You've forgotten a leading slash (/), e.g. you have posts/list instead
         of /posts/list in your server.ts or test file
  `;

  res.status(HTTP_STATUS.NOT_FOUND).json({ error: ERROR_TYPES.ROUTE_NOT_FOUND, message });
});

// Centralised error handler to support functions that throw ToohakError.
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  // If the error is a ToohakError, it's an expected failure (e.g. bad user input).
  // We map its type to the correct HTTP status code.
  if (err instanceof ToohakError) {
    const errorType = err.error;
    // Default to 400 for client errors.
    let status = HTTP_STATUS.BAD_REQUEST;

    switch (errorType) {
      case ERROR_TYPES.UNAUTHORISED:
        // 401: The user's session is invalid or missing. NOT AUTHENTICATED.
        status = HTTP_STATUS.UNAUTHORISED;
        break;

      case ERROR_TYPES.INVALID_QUIZ_ID:
        // 403: The user is authenticated (valid session), but is not the owner of this specific quiz. FORBIDDEN.
        status = HTTP_STATUS.FORBIDDEN;
        break;

      case ERROR_TYPES.ROUTE_NOT_FOUND:
        // 404: The requested URL does not match any defined route.
        status = HTTP_STATUS.NOT_FOUND;
        break;

      // All other defined application errors are a result of invalid client input. 400 Bad Request.
      case ERROR_TYPES.INVALID_CREDENTIALS:
      case ERROR_TYPES.INVALID_EMAIL:
      case ERROR_TYPES.INVALID_FIRST_NAME:
      case ERROR_TYPES.INVALID_LAST_NAME:
      case ERROR_TYPES.INVALID_PASSWORD:
      case ERROR_TYPES.INVALID_OLD_PASSWORD:
      case ERROR_TYPES.INVALID_NEW_PASSWORD:
      case ERROR_TYPES.INVALID_ECHO:
      case ERROR_TYPES.INVALID_QUIZ_NAME:
      case ERROR_TYPES.DUPLICATE_QUIZ_NAME:
      case ERROR_TYPES.INVALID_DESCRIPTION:
      case ERROR_TYPES.INVALID_THUMBNAIL:
      case ERROR_TYPES.INVALID_QUESTION:
      case ERROR_TYPES.INVALID_QUESTION_ID:
      case ERROR_TYPES.INVALID_ANSWERS:
      case ERROR_TYPES.INVALID_TIMELIMIT:
        status = HTTP_STATUS.BAD_REQUEST;
        break;

      // The default case handles any other future ToohakErrors
      default:
        status = HTTP_STATUS.BAD_REQUEST;
        break;
    }

    return res.status(status).json({ error: errorType, message: err.message });
  }

  // If the error is NOT a ToohakError, it's an unexpected bug in our code.
  console.error('Unexpected server error:', err);
  return res.status(500).json({ error: 'SERVER_ERROR', message: 'An unexpected internal server error occurred.' });
});

// start server
const server = app.listen(PORT, HOST, () => {
  // DO NOT CHANGE THIS LINE
  console.log(`⚡️ Server started on port ${PORT} at ${HOST}`);
});

// For coverage, handle Ctrl+C gracefully
process.on('SIGINT', () => {
  server.close(() => {
    console.log('Shutting down server gracefully.');
    process.exit();
  });
});
