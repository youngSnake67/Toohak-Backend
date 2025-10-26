import express, { json, Request, Response } from 'express';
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
import { ErrorObject } from './interfaces';
import { adminAuthLogin, adminAuthLogout, adminAuthRegister, adminUserDetails, adminUserDetailsUpdate, adminUserPasswordUpdate } from './auth';
import { adminQuizInfo, adminQuizDescriptionUpdate, adminQuizCreate, adminQuizRemove, adminQuizList, adminQuizNameUpdate, adminQuizQuestionCreate, adminQuizThumbnailUpdate, adminQuizQuestionUpdate, adminQuizQuestionRemove } from './quiz';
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
app.get('/echo', (req: Request, res: Response) => {
  const result = echo(req.query.echo as string);

  if ('error' in result && result.error === 'INVALID_ECHO') {
    return res.status(400).json(result);
  }

  return res.json(result);
});

// Registers a new admin user and returns a session token or an error
app.post('/v1/admin/auth/logout', (req: Request, res: Response) => {
  const session = req.header('session');

  // Handle when session is empty or invalid in header
  if (!session || !getUserIdFromSession(session)) {
    return res.status(401).json({
      error: 'UNAUTHORISED',
      message: 'Session in header is empty or missing.'
    });
  }

  // Log out user using adminAuthLogout
  const result = adminAuthLogout(session);

  // success case
  return res.status(200).json(result);
});

/*
 * route: DELETE /v1/admin/quiz/{quizid}/question/{questionid}
 * description: Deletes a question from the given quiz
*/
app.delete('/v1/admin/quiz/:quizid/question/:questionid', (req: Request, res: Response) => {
  const session = req.header('session');
  if (!session) {
    return res.status(401).json({
      error: 'UNAUTHORISED',
      message: 'Session header is missing'
    });
  }

  // obtain the userId from the session
  const userId = getUserIdFromSession(session);

  if (userId === null) {
    // an invalid session is a 401 error
    return res.status(401).json({
      error: 'UNAUTHORISED',
      message: 'Invalid session'
    });
  };

  const quizId = parseInt(req.params.quizid);
  const questionId = parseInt(req.params.questionid);

  // call adminQuizQuestionRemove
  const result = adminQuizQuestionRemove(userId, quizId, questionId);

  if ('error' in result) {
    if (result.error === 'INVALID_QUIZ_ID') {
      return res.status(403).json(result);
    }
    return res.status(400).json(result);
  }

  // return success status
  return res.status(200).json(result);
});

/*
 * route: GET /v1/admin/quiz/list
 * description: obtains a list of quizzes which the given user owns
*/
app.get('/v1/admin/quiz/list', (req: Request, res: Response) => {
  const session = req.header('session');
  if (!session) {
    return res.status(401).json({
      error: 'UNAUTHORISED',
      message: 'Session header is missing'
    });
  }

  // obtain the userId from the session
  const userId = getUserIdFromSession(session);

  if (userId === null) {
    // an invalid session is a 401 error
    return res.status(401).json({
      error: 'UNAUTHORISED',
      message: 'Invalid session'
    });
  };

  // call adminQuizList
  const result = adminQuizList(userId);

  // return success status
  return res.status(200).json(result);
});

/**
 * route: PUT '/v1/admin/quiz/:quizid/name'
 * description: Updates the name of a given quiz
*/
app.put('/v1/admin/quiz/:quizid/name', (req: Request, res: Response) => {
  const session = req.header('session');
  if (!session) {
    return res.status(401).json({
      error: 'UNAUTHORISED',
      message: 'Session header is missing'
    });
  }

  // obtain the userId from the session
  const userId = getUserIdFromSession(session);

  if (userId === null) {
    // an invalid session is a 401 error
    return res.status(401).json({
      error: 'UNAUTHORISED',
      message: 'Invalid session'
    });
  };

  // call adminQuizNameUpdate
  const { name } = req.body;
  const quizId = parseInt(req.params.quizid);
  const result = adminQuizNameUpdate(userId, quizId, name);

  // if it results in an error return the appropriate error code
  if ('error' in result) {
    if (result.error === 'INVALID_QUIZ_ID') {
      return res.status(403).json(result);
    }
    return res.status(400).json(result);
  }

  // return success status
  return res.status(200).json(result);
});

/*
 * Route: PUT /v1/admin/user/details
 * Description: Updates the users details given a change in either or all of new, email, FirstName, LastName,
 * Given their session
 */
app.put('/v1/admin/user/details', (req: Request, res: Response) => {
  // get session from the header
  const session = req.header('session');

  // Handle when session is empty or invalid in header
  if (!session || !getUserIdFromSession(session)) {
    return res.status(401).json({
      error: 'UNAUTHORISED',
      message: 'Session in header is empty or missing.'
    });
  }

  // get the userId connected to the the session
  const userId = getUserIdFromSession(session)!;

  // get details from body being passed in
  const { email, nameFirst, nameLast } = req.body;

  // change the user details by using the adminUserDetailsUpdate

  const result = adminUserDetailsUpdate(userId, email, nameFirst, nameLast);

  if ('error' in result) {
    return res.status(400).json(result);
  } else {
    return res.status(200).json(result);
  }
});

/*
 * Route: DELETE /v1/admin/quiz/:quizid
 * Description: deletes a quiz from a given user's set of quizzes.
 */
app.delete('/v1/admin/quiz/:quizId', (req: Request, res: Response) => {
  const session = req.header('session');
  if (!session) {
    return res.status(401).json({
      error: 'UNAUTHORISED',
      message: 'session does not exist'
    });
  }

  // obtain the userId from the session
  const userId = getUserIdFromSession(session);

  if (userId === null) {
    // an invalid session is a 401 error
    return res.status(401).json({
      error: 'UNAUTHORISED',
      message: 'Invalid session'
    });
  }

  // convert the parameter quizId to an integer
  const quizId = parseInt(req.params.quizId);

  // call adminQuizRemove
  const result = adminQuizRemove(userId, quizId);

  // if there is an input issue such as invalid quizId
  if ('error' in result) {
    if (result.error === 'INVALID_QUIZ_ID') {
      return res.status(403).json(result);
    }
    return res.status(400).json(result);
  }

  // return success status
  return res.status(200).json(result);
});

// Resets the application state and returns empty object
app.delete('/v1/clear', (req: Request, res: Response) => {
  // call clear
  const result = clear();

  // clear has no error and error code so not needed for this route

  // return status code and object
  return res.status(200).json(result);
});

// Registers a new admin user and returns a session token or an error
app.post('/v1/admin/auth/register', (req: Request, res: Response) => {
  const { email, password, nameFirst, nameLast } = req.body;
  const result = adminAuthRegister(email, password, nameFirst, nameLast);

  if ('error' in result) {
    return res.status(400).json(result as ErrorObject);
  }

  return res.status(200).json({ session: result.session });
});

// Takes in information about a admin user and allows login if details are correct
app.post('/v1/admin/auth/login', (req: Request, res: Response) => {
  // get email field and password from the request body
  const { email, password } = req.body;

  const result = adminAuthLogin(email, password);

  // error case (400 error)
  if ('error' in result) {
    return res.status(400).json(result);
  } else {
    // success case (200 status code)
    return res.status(200).json(result);
  }
});

// Retrieves detailed info for a quiz by ID, requiring a valid admin session.
app.get('/v1/admin/quiz/:quizid', (req: Request, res: Response) => {
  const session = req.header('session');
  const quizId = Number(req.params.quizid);

  // Check for missing or invalid session
  if (!session || !getUserIdFromSession(session)) {
    return res.status(401).json({
      error: 'UNAUTHORISED',
      message: 'Session is empty or invalid'
    });
  }

  const userId = getUserIdFromSession(session)!;

  // Call adminQuizInfo from quiz.ts
  const quizInfo = adminQuizInfo(userId, quizId);

  if ('error' in quizInfo) {
    // 403 if invalid quiz or belongs to another user
    if (quizInfo.error === 'INVALID_QUIZ_ID') {
      return res.status(403).json(quizInfo);
    }
    return res.status(400).json(quizInfo);
  }

  // Success
  return res.status(200).json(quizInfo);
});

// Creates a quiz given a valid user and hence, session
// Returns QuizIdReturn object or error object
app.post('/v1/admin/quiz', (req: Request, res: Response) => {
  // Set variables based on given request
  const session = req.header('session');
  const { name, description } = req.body;

  // Check for missing or invalid session
  if (!session || !getUserIdFromSession(session)) {
    return res.status(401).json({
      error: 'UNAUTHORISED',
      message: 'Session is empty or invalid'
    });
  }

  // Get userId parameter using session
  const userId = getUserIdFromSession(session) as number;

  // Call adminQuizCreate for main functionality
  const quizCreate = adminQuizCreate(userId, name, description);

  // Error handling if updatePassword fails
  if ('error' in quizCreate) {
    return res.status(400).json(quizCreate);
  }

  // Success case
  return res.status(200).json(quizCreate);
});

// Updates a user's password given a session Id, old password and a new password
// Returns empty object or error object
app.put('/v1/admin/user/password', (req: Request, res: Response) => {
  // Set variables based on given request
  const session = req.header('session');
  const { oldPassword, newPassword } = req.body;

  // Check for missing or invalid session
  if (!session || !getUserIdFromSession(session)) {
    return res.status(401).json({
      error: 'UNAUTHORISED',
      message: 'Session is empty or invalid'
    });
  }

  // Get userId parameter using session
  const userId = getUserIdFromSession(session) as number;

  // Call adminUserPasswordUpdate for main functionality
  const updatePassword = adminUserPasswordUpdate(userId, oldPassword, newPassword);

  // Error handling if updatePassword fails
  if ('error' in updatePassword) {
    return res.status(400).json(updatePassword);
  }

  // Success case
  return res.status(200).json(updatePassword);
});

/**
 * Route: GET /v1/admin/user/details
 * Description: Get the details of the currently logged-in admin user
 */
app.get('/v1/admin/user/details', (req: Request, res: Response) => {
  // Extract the session from the request header
  const session = req.header('session');
  if (!session) {
    // Handle the case where the header is missing
    return res.status(401).json({
      error: 'UNAUTHORISED',
      message: 'Session header is missing.'
    });
  }

  // Authenticate the session to get the user ID
  const userId = getUserIdFromSession(session);

  // Handle authentication failure
  if (userId === null) {
    // An invalid session is a 401 Unauthorised error
    return res.status(401).json({
      error: 'UNAUTHORISED',
      message: 'Session is empty or invalid.'
    });
  }

  // Call the logic function with the validated user ID
  const result = adminUserDetails(userId);

  // Check if the logic function returned an error (e.g., user not found)
  if ('error' in result) {
    return res.status(401).json(result);
  }

  // If successful, return a 200 OK status with the user details
  return res.status(200).json(result);
});

/**
 * Route: PUT /v1/admin/quiz/:quizid/description
 * Description: Update the description of a specific quiz owned by the logged-in user
 */
app.put('/v1/admin/quiz/:quizid/description', (req: Request, res: Response) => {
  // Extract the session from the request header
  const session = req.header('session');
  if (!session) {
    // Handle the case where the header is missing
    return res.status(401).json({
      error: 'UNAUTHORISED',
      message: 'Session header is missing.'
    });
  }

  // Authenticate the session to get the user ID
  const userId = getUserIdFromSession(session);

  // Handle authentication failure
  if (userId === null) {
    // An invalid session is a 401 Unauthorised error
    return res.status(401).json({
      error: 'UNAUTHORISED',
      message: 'Session is empty or invalid.'
    });
  }

  // Parse the quizId (string) to a number
  const quizId = parseInt(req.params.quizid);
  const { description } = req.body;

  // Call to update the description
  const result = adminQuizDescriptionUpdate(userId, quizId, description);

  // Handle error checking
  if ('error' in result) {
    // Handle specific errors with their corresponding status codes as per the spec
    if (result.error === 'INVALID_QUIZ_ID') {
      // 403 Forbidden: User is authenticated but not authorised for this specific quiz
      return res.status(403).json(result);
    } else if (result.error === 'INVALID_DESCRIPTION') {
      // 400 Bad Request: The user's input data was invalid
      return res.status(400).json(result);
    }
  }

  // If successful, return a 200 OK status with the result (an empty object)
  return res.status(200).json(result);
});

// Updates a quiz's thumbnail given a session token, quizId and a thumbnail URL.
// Returns empty object or error object
app.put('/v1/admin/quiz/:quizid/thumbnail', (req: Request, res: Response) => {
  // Set variables based on given request
  const session = req.header('session');
  const quizId = parseInt(req.params.quizid);
  const { thumbnailUrl } = req.body;

  // Check for missing or invalid session
  if (!session || !getUserIdFromSession(session)) {
    return res.status(401).json({
      error: 'UNAUTHORISED',
      message: 'Session is empty or invalid'
    });
  }

  // Get userId parameter using session
  const userId = getUserIdFromSession(session) as number;

  // Call adminQuizThumbnailUpdate main functionality
  const thumbnailUpdate = adminQuizThumbnailUpdate(userId, quizId, thumbnailUrl);

  if ('error' in thumbnailUpdate) {
    if (thumbnailUpdate.error === 'INVALID_QUIZ_ID') {
      return res.status(403).json(thumbnailUpdate);
    }
    return res.status(400).json(thumbnailUpdate);
  }

  return res.status(200).json(thumbnailUpdate);
});

/**
 * Route: POST /v1/admin/quiz/:quizid/question
 * Description: Creates a new question for a specified quiz owned by the logged-in user
 */
app.post('/v1/admin/quiz/:quizid/question', (req: Request, res: Response) => {
  // Authenticate user via session header
  const session = req.header('session');
  if (!session) {
    return res.status(401).json({ error: 'UNAUTHORISED', message: 'Session header is missing.' });
  }

  const userId = getUserIdFromSession(session);
  if (userId === null) {
    return res.status(401).json({ error: 'UNAUTHORISED', message: 'Session is empty or invalid.' });
  }

  // Extract parameters from the request path and body
  const quizId = parseInt(req.params.quizid);
  const { questionBody } = req.body;

  // Call the core logic function
  const result = adminQuizQuestionCreate(userId, quizId, questionBody);

  // Error handling
  if ('error' in result) {
    // 403 Forbidden: User is authenticated but not authorised for this specific quiz
    if (result.error === 'INVALID_QUIZ_ID') {
      return res.status(403).json(result);
    }
    // 400 Bad Request: The user's input data was invalid
    // This covers INVALID_QUESTION, INVALID_ANSWERS, INVALID_TIMELIMIT, INVALID_THUMBNAIL
    return res.status(400).json(result);
  }

  // Success: return a 200 OK status with the new question's ID
  return res.status(200).json(result);
});

/**
* Route: PUT /v1/admin/quiz/:quizid/question/:questionid
* Description: Updates an existing question in a given quiz owned by the logged-in user.
* Also updates the quiz's last edited time and randomises answer colours.
*/
app.put('/v1/admin/quiz/:quizid/question/:questionid', (req: Request, res: Response) => {
  const session = req.header('session');
  if (!session) {
    return res.status(401).json({ error: 'UNAUTHORISED', message: 'Session header is missing.' });
  }

  const userId = getUserIdFromSession(session);
  if (userId === null) {
    return res.status(401).json({ error: 'UNAUTHORISED', message: 'Session is empty or invalid.' });
  }

  const quizId = parseInt(req.params.quizid);
  const questionId = parseInt(req.params.questionid);
  const { questionBody } = req.body;

  const result = adminQuizQuestionUpdate(userId, quizId, questionId, questionBody);

  if ('error' in result) {
    if (result.error === 'INVALID_QUIZ_ID') {
      return res.status(403).json(result);
    }
    return res.status(400).json(result);
  }

  return res.status(200).json(result);
});

// ====================================================================
//  ================= WORK IS DONE ABOVE THIS LINE ===================
// ====================================================================

app.use((req: Request, res: Response) => {
  const message = `
    Route not found - This could be because:
      0. You have defined routes below (not above) this middleware in server.ts
      1. You have not implemented the route ${req.method} ${req.path}
      2. There is a typo in either your test or server, e.g. /posts/list in one
         and, incorrectly, /post/list in the other
      3. You are using 'npm start' (instead of 'npm run dev') to start your server and
         have forgotten to manually restart to load the new changes
      4. You've forgotten a leading slash (/), e.g. you have posts/list instead
         of /posts/list in your server.ts or test file
  `;

  res.status(404).json({ error: 'ROUTE_NOT_FOUND', message });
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
