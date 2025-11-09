import express, { json, Request, Response, NextFunction } from 'express';
import morgan from 'morgan';
import config from './config.json';
import cors from 'cors';
import YAML from 'yaml';
import sui from 'swagger-ui-express';
import fs from 'fs';
import path from 'path';
import process from 'process';
import { clear, saveData, loadData } from './other';
import { ToohakError } from './toohakError';
import { adminAuthLogin, adminAuthLogout, adminAuthRegister, adminUserDetails, adminUserDetailsUpdate, adminUserPasswordUpdate } from './auth';
import { ERROR_TYPES, HTTP_STATUS, ROUTES, HEADERS } from './constants';
import { adminQuizInfo, adminQuizDescriptionUpdate, adminQuizCreate, adminQuizRemove, adminQuizList, adminQuizNameUpdate, adminQuizQuestionCreate, adminQuizThumbnailUpdate, adminQuizQuestionUpdate, adminQuizQuestionRemove, adminQuizGameStart, adminQuizGameStateUpdate, adminQuizGameResults, adminQuizGameInfo, adminQuizGameList } from './quiz';
import { validateSession } from './sessions';
import { echo } from './newecho';
import { joinGame, playerGuestStatus, adminPlayerSubmitAnswer, adminPlayerQuestionInfo, playerQuestionResults, playerResults } from './player';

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
app.get(ROUTES.ECHO, (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = echo(req.query.echo as string);
    res.status(HTTP_STATUS.OK).json(result);
  } catch (err) {
    next(err);
  }
});

app.get(ROUTES.PLAYER.GUEST_STATUS, (req: Request, res: Response, next: NextFunction) => {
  try {
    // get player id
    const playerId = Number(req.params.playerid);

    const result = playerGuestStatus(playerId);

    // Success
    res.status(HTTP_STATUS.OK).json(result);
  } catch (err) {
    next(err);
  }
});

/*
 * Route: POST /v1/player/join
 * Description: Allow a guest player to join a game session in LOBBY state.
 * If playerName is empty, a random name is generated.
 */
app.post(ROUTES.PLAYER.JOIN, (req: Request, res: Response, next: NextFunction) => {
  try {
    const { gameId, playerName } = req.body;
    const result = joinGame(gameId, playerName);
    res.status(HTTP_STATUS.OK).json(result);
  } catch (err) {
    next(err);
  }
});

/*
 * Route: GET /v1/admin/quiz/:quizid/game/:gameid
 * Description: Returns the information of a game
 */
app.get(ROUTES.ADMIN.QUIZ.GAME.BY_ID, (req: Request, res: Response, next: NextFunction) => {
  try {
    const session = req.header(HEADERS.SESSION);
    const quizId = parseInt(req.params.quizid);
    const gameId = parseInt(req.params.gameid);
    const userId = validateSession(session);
    const result = adminQuizGameInfo(userId, gameId, quizId);
    res.status(HTTP_STATUS.OK).json(result);
  } catch (err) {
    next(err);
  }
});

/*
 * Route: GET /v1/admin/quiz/:quizid/games
 * Description: Creates a list of active and inactive game Ids of a quiz
 */
app.get(ROUTES.ADMIN.QUIZ.GAME.LIST, (req: Request, res: Response, next: NextFunction) => {
  try {
    const session = req.header(HEADERS.SESSION);
    const userId = validateSession(session);
    const quizId = parseInt(req.params.quizid);
    const result = adminQuizGameList(userId, quizId);
    res.status(HTTP_STATUS.OK).json(result);
  } catch (err) {
    next(err);
  }
});

/*
 * Route: POST /v1/admin/auth/logout
 * Description: Logs out the currently logged-in user by invalidating their session token.
 */
app.post(ROUTES.ADMIN.AUTH.LOGOUT, (req: Request, res: Response, next: NextFunction) => {
  try {
    const session = req.header(HEADERS.SESSION);
    validateSession(session); // This will throw if session is invalid
    const result = adminAuthLogout(session!);
    res.status(HTTP_STATUS.OK).json(result);
  } catch (err) {
    next(err);
  }
});

/*
 * Route: DELETE /v2/admin/quiz/:quizid/question/:questionid
 * Description: Deletes a question from the given quiz owned by the logged-in user.
 */
app.delete(ROUTES.ADMIN.QUIZ.QUESTION.BY_ID2, (req: Request, res: Response, next: NextFunction) => {
  try {
    const session = req.header(HEADERS.SESSION);
    const quizId = parseInt(req.params.quizid);
    const questionId = parseInt(req.params.questionid);
    const userId = validateSession(session);
    const result = adminQuizQuestionRemove(userId, quizId, questionId);
    res.status(HTTP_STATUS.OK).json(result);
  } catch (err) {
    next(err);
  }
});

/*
 * Route: GET /v1/admin/quiz/list
 * Description: Obtains a list of quizzes which the given user owns.
 */
app.get(ROUTES.ADMIN.QUIZ.LIST, (req: Request, res: Response, next: NextFunction) => {
  try {
    const session = req.header(HEADERS.SESSION);
    const userId = validateSession(session);
    const result = adminQuizList(userId);
    res.status(HTTP_STATUS.OK).json(result);
  } catch (err) {
    next(err);
  }
});

/*
 * Route: PUT /v1/admin/quiz/:quizid/name
 * Description: Updates the name of a given quiz owned by the logged-in user.
 */
app.put(ROUTES.ADMIN.QUIZ.NAME, (req: Request, res: Response, next: NextFunction) => {
  try {
    const session = req.header(HEADERS.SESSION);
    const { name } = req.body;
    const quizId = parseInt(req.params.quizid);
    const userId = validateSession(session);
    const result = adminQuizNameUpdate(userId, quizId, name);
    res.status(HTTP_STATUS.OK).json(result);
  } catch (err) {
    next(err);
  }
});

/*
 * Route: PUT /v1/admin/user/details
 * Description: Updates the users details given a change in either or all of new, email, FirstName, LastName,
 * Given their session
 */
app.put(ROUTES.ADMIN.USER.DETAILS, (req: Request, res: Response, next: NextFunction) => {
  try {
    const session = req.header(HEADERS.SESSION);
    const { email, nameFirst, nameLast } = req.body;
    const userId = validateSession(session);
    const result = adminUserDetailsUpdate(userId, email, nameFirst, nameLast);
    res.status(HTTP_STATUS.OK).json(result);
  } catch (err) {
    next(err);
  }
});

/*
 * Route: DELETE /v2/admin/quiz/:quizid
 * Description: Deletes a quiz owned by the logged-in user, but prevents deletion if any active game exists.
 */
app.delete(ROUTES.ADMIN.QUIZ.BY_ID2, (req: Request, res: Response, next: NextFunction) => {
  try {
    const session = req.header(HEADERS.SESSION);
    const quizId = parseInt(req.params.quizid);
    const userId = validateSession(session);
    const result = adminQuizRemove(userId, quizId);
    res.status(HTTP_STATUS.OK).json(result);
  } catch (err) {
    next(err);
  }
});

/*
 * Route: DELETE /v1/clear
 * Description: Resets the application state and returns an empty object.
 */
app.delete(ROUTES.CLEAR, (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = clear();
    res.status(HTTP_STATUS.OK).json(result);
  } catch (err) {
    next(err);
  }
});

/*
 * Route: POST /v1/admin/auth/register
 * Description: Registers a new admin user and returns a session token or an error.
 */
app.post(ROUTES.ADMIN.AUTH.REGISTER, (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password, nameFirst, nameLast } = req.body;
    const result = adminAuthRegister(email, password, nameFirst, nameLast);
    res.status(HTTP_STATUS.OK).json(result);
  } catch (err) {
    next(err);
  }
});

/*
 * Route: POST /v1/admin/auth/login
 * Description: Authenticates an admin user and returns a session token if details are correct.
 */
app.post(ROUTES.ADMIN.AUTH.LOGIN, (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body;
    const result = adminAuthLogin(email, password);
    res.status(HTTP_STATUS.OK).json(result);
  } catch (err) {
    next(err);
  }
});

/*
 * Route: GET /v1/admin/quiz/:quizid
 * Description: Retrieves detailed info for a quiz by ID, requiring a valid admin session.
 */
app.get(ROUTES.ADMIN.QUIZ.BY_ID, (req: Request, res: Response, next: NextFunction) => {
  try {
    const session = req.header(HEADERS.SESSION);
    const quizId = Number(req.params.quizid);
    const userId = validateSession(session);
    const result = adminQuizInfo(userId, quizId);
    res.status(HTTP_STATUS.OK).json(result);
  } catch (err) {
    next(err);
  }
});

/*
 * Route: POST /v1/admin/quiz
 * Description: Creates a quiz for the logged-in user and returns the quiz ID or an error object.
 */
app.post(ROUTES.ADMIN.QUIZ.BASE, (req: Request, res: Response, next: NextFunction) => {
  try {
    const session = req.header(HEADERS.SESSION);
    const { name, description } = req.body;
    const userId = validateSession(session);
    const result = adminQuizCreate(userId, name, description);
    res.status(HTTP_STATUS.OK).json(result);
  } catch (err) {
    next(err);
  }
});

/*
 * Route: PUT /v1/admin/user/password
 * Description: Updates a user's password given a session ID, old password, and new password.
 */
app.put(ROUTES.ADMIN.USER.PASSWORD, (req: Request, res: Response, next: NextFunction) => {
  try {
    const session = req.header(HEADERS.SESSION);
    const { oldPassword, newPassword } = req.body;
    const userId = validateSession(session);
    const result = adminUserPasswordUpdate(userId, oldPassword, newPassword);
    res.status(HTTP_STATUS.OK).json(result);
  } catch (err) {
    next(err);
  }
});

/*
 * Route: GET /v1/admin/user/details
 * Description: Get the details of the currently logged-in admin user.
 */
app.get(ROUTES.ADMIN.USER.DETAILS, (req: Request, res: Response, next: NextFunction) => {
  try {
    const session = req.header(HEADERS.SESSION);
    const userId = validateSession(session);
    const result = adminUserDetails(userId);
    res.status(HTTP_STATUS.OK).json(result);
  } catch (err) {
    next(err);
  }
});

/*
 * Route: PUT /v1/admin/quiz/:quizid/description
 * Description: Update the description of a specific quiz owned by the logged-in user.
 */
app.put(ROUTES.ADMIN.QUIZ.DESCRIPTION, (req: Request, res: Response, next: NextFunction) => {
  try {
    const session = req.header(HEADERS.SESSION);
    const quizId = parseInt(req.params.quizid);
    const { description } = req.body;
    const userId = validateSession(session);
    const result = adminQuizDescriptionUpdate(userId, quizId, description);
    res.status(HTTP_STATUS.OK).json(result);
  } catch (err) {
    next(err);
  }
});

/*
 * Route: PUT /v1/admin/quiz/:quizid/thumbnail
 * Description: Updates a quiz's thumbnail given a session token, quiz ID, and new thumbnail URL.
 */
app.put(ROUTES.ADMIN.QUIZ.THUMBNAIL, (req: Request, res: Response, next: NextFunction) => {
  try {
    const session = req.header(HEADERS.SESSION);
    const quizId = parseInt(req.params.quizid);
    const { thumbnailUrl } = req.body;
    const userId = validateSession(session);
    const result = adminQuizThumbnailUpdate(userId, quizId, thumbnailUrl);
    res.status(HTTP_STATUS.OK).json(result);
  } catch (err) {
    next(err);
  }
});

/*
 * Route: POST /v1/admin/quiz/:quizid/question
 * Description: Creates a new question for a specified quiz owned by the logged-in user.
 */
app.post(ROUTES.ADMIN.QUIZ.QUESTION.CREATE, (req: Request, res: Response, next: NextFunction) => {
  try {
    const session = req.header(HEADERS.SESSION);
    const quizId = parseInt(req.params.quizid);
    const { questionBody } = req.body;
    const userId = validateSession(session);
    const result = adminQuizQuestionCreate(userId, quizId, questionBody);
    res.status(HTTP_STATUS.OK).json(result);
  } catch (err) {
    next(err);
  }
});

/*
 * Route: PUT /v1/admin/quiz/:quizid/question/:questionid
 * Description: Updates an existing question in a given quiz owned by the logged-in user.
 * Also updates the quiz's last edited time and randomises answer colours.
 */
app.put(ROUTES.ADMIN.QUIZ.QUESTION.BY_ID, (req: Request, res: Response, next: NextFunction) => {
  try {
    const session = req.header(HEADERS.SESSION);
    const quizId = parseInt(req.params.quizid);
    const questionId = parseInt(req.params.questionid);
    const { questionBody } = req.body;
    const userId = validateSession(session);
    const result = adminQuizQuestionUpdate(userId, quizId, questionId, questionBody);
    res.status(HTTP_STATUS.OK).json(result);
  } catch (err) {
    next(err);
  }
});

/*
* Route: POST /v1/admin/quiz/:quizid/game/start
* Description: Starts a new game for a quiz owned by the logged-in user.
*/
app.post(ROUTES.ADMIN.QUIZ.GAME.START, (req: Request, res: Response, next: NextFunction) => {
  try {
    const session = req.header(HEADERS.SESSION);
    const userId = validateSession(session);
    const quizId = parseInt(req.params.quizid);
    const { autoStartNum } = req.body;
    const result = adminQuizGameStart(userId, quizId, autoStartNum);
    res.status(HTTP_STATUS.OK).json(result);
  } catch (err) {
    next(err);
  }
});

/*
 * Route: PUT /v1/admin/quiz/:quizid/game/:gameid
 * Description: Update the state of a game session using specific actions.
 */
app.put(ROUTES.ADMIN.QUIZ.GAME.BY_ID, (req: Request, res: Response, next: NextFunction) => {
  try {
    const session = req.header(HEADERS.SESSION);
    const quizId = parseInt(req.params.quizid);
    const gameId = parseInt(req.params.gameid);
    const { action } = req.body;
    const userId = validateSession(session);
    const result = adminQuizGameStateUpdate(userId, quizId, gameId, action);
    res.status(HTTP_STATUS.OK).json(result);
  } catch (err) {
    next(err);
  }
});

/*
* Route: GET /v1/player/:playerid/question/:questionposition
* Description: Get the current question information for a player.
*/
app.get(ROUTES.ADMIN.QUIZ.QUESTION.POSITION, (req: Request, res: Response, next: NextFunction) => {
  try {
    const playerId = parseInt(req.params.playerid);
    const questionPosition = parseInt(req.params.questionposition);
    const result = adminPlayerQuestionInfo(playerId, questionPosition);
    res.status(HTTP_STATUS.OK).json(result);
  } catch (err) {
    next(err);
  }
});

/*
 * Route: PUT /v1/player/:playerid/question/:questionposition/answer
 * Description: Allow a player to submit answer(s) to the currently active question.
 */
app.put(ROUTES.PLAYER.QUESTION_ANSWER, (req: Request, res: Response, next: NextFunction) => {
  try {
    const playerId = parseInt(req.params.playerid);
    const questionPosition = parseInt(req.params.questionposition);
    const { answerIds } = req.body;
    const result = adminPlayerSubmitAnswer(playerId, questionPosition, answerIds);
    res.status(HTTP_STATUS.OK).json(result);
  } catch (err) {
    next(err);
  }
});

/*
 * Route: GET /v1/player/:playerid/question/:questionposition/results
 * Description: Get the results for a specific question of the game the player is in
 */
app.get(ROUTES.PLAYER.QUESTION_RESULTS, (req: Request, res: Response, next: NextFunction) => {
  try {
    const playerId = parseInt(req.params.playerid);
    const questionPosition = parseInt(req.params.questionposition);

    const result = playerQuestionResults(playerId, questionPosition);

    res.status(HTTP_STATUS.OK).json(result);
  } catch (err) {
    next(err);
  }
});

/*
 * Route: GET /v1/admin/quiz/:quizid/game/:gameid/results
 * Description: Retrieves the final results for a completed quiz game.
 */
app.get(ROUTES.ADMIN.QUIZ.GAME.RESULTS, (req: Request, res: Response, next: NextFunction) => {
  try {
    // Fetch parameters from  request
    const session = req.header(HEADERS.SESSION);
    const quizId = parseInt(req.params.quizid);
    const gameId = parseInt(req.params.gameid);

    // Main function call
    const result = adminQuizGameResults(session, quizId, gameId);

    res.status(HTTP_STATUS.OK).json(result);
  } catch (err) {
    // Pass errors to central error handler
    next(err);
  }
});

/*
 * Route: GET /v1/player/:playerid/results
 * Description: Get the final results for a completed game that the player participated in.
 */
app.get(ROUTES.PLAYER.RESULTS, (req: Request, res: Response, next: NextFunction) => {
  try {
    const playerId = parseInt(req.params.playerid);

    const result = playerResults(playerId);

    res.status(HTTP_STATUS.OK).json(result);
  } catch (err) {
    next(err);
  }
});

// load data at the start of the server
loadData();

// save data every 10 seconds
setInterval(() => {
  saveData();
}, 10000);

// ====================================================================
//  ================= WORK IS DONE ABOVE THIS LINE ===================
// ====================================================================

// Handler for routes that are not found.
app.use((req: Request, res: Response, next: NextFunction) => {
  // We create a new ToohakError for a 404, which our middleware will handle.
  const err = new ToohakError(ERROR_TYPES.ROUTE_NOT_FOUND, `Route ${req.method} ${req.path} not found.`);
  next(err);
});

// Centralised error handler. Catches all errors passed by next(err).
app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
  if (err instanceof ToohakError) {
    const errorType = err.error;
    let status;
    switch (errorType) {
      case ERROR_TYPES.UNAUTHORISED:
        status = HTTP_STATUS.UNAUTHORISED;
        break;
      case ERROR_TYPES.INVALID_QUIZ_ID:
        status = HTTP_STATUS.FORBIDDEN;
        break;
      case ERROR_TYPES.ACTIVE_GAME_EXISTS:
        status = HTTP_STATUS.BAD_REQUEST;
        break;
      case ERROR_TYPES.ROUTE_NOT_FOUND:
        status = HTTP_STATUS.NOT_FOUND;
        break;
      default:
        // All other known application errors default to 400 Bad Request.
        status = HTTP_STATUS.BAD_REQUEST;
        break;
    }
    res.status(status).json({ error: errorType, message: err.message });
  } else {
    // If the error is not a ToohakError, it's an unexpected server bug.
    console.error('Unexpected server error:', err);
    res.status(500).json({ error: 'SERVER_ERROR', message: 'An unexpected internal server error occurred.' });
  }

  next();
});

// start server
const server = app.listen(PORT, HOST, () => {
  console.log(`⚡️ Server started on port ${PORT} at ${HOST}`);
});

process.on('SIGINT', () => {
  server.close(() => {
    console.log('Shutting down server gracefully.');
    process.exit();
  });
});
