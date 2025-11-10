import request, { HttpVerb } from 'sync-request-curl';
import config from '../config.json';

// Create constant for server url
const SERVER_URL = `${config.url}:${config.port}`;

// Create universal return type for typescript safety
// This is to prevent redundant creation of return type for EVERY wrapper
// Body is of type 'unknown' rather than 'any' so that ESlint will be happy
interface RequestResult {
  body: unknown;
  statusCode: number;
};

// PATH constants
const PATH_CLEAR = '/v1/clear';
const PATH_AUTH_REGISTER = '/v1/admin/auth/register';
const PATH_AUTH_LOGIN = '/v1/admin/auth/login';
const PATH_AUTH_LOGOUT = '/v1/admin/auth/logout';
const PATH_USER_DETAILS = '/v1/admin/user/details';
const PATH_USER_PASSWORD = '/v1/admin/user/password';
const PATH_QUIZ_LIST = '/v1/admin/quiz/list';
const PATH_QUIZ = '/v1/admin/quiz';
const PATH_QUIZ_V2 = '/v2/admin/quiz';
const PATH_PLAYER_JOIN = '/v1/player/join';
const PATH_PLAYER = '/v1/player';

/**
 * Wrapper for the clear() function
 *
 * Sends HTTP DELETE request to /v1/clear route to reset application state
 *
 * @returns {RequestResult}
 */
export function reqClear(): RequestResult {
  const res = request('DELETE' as HttpVerb, SERVER_URL + PATH_CLEAR, {});

  return {
    body: JSON.parse(res.body.toString()),
    statusCode: res.statusCode
  };
}

/**
 * Wrapper for adminAuthRegister function
 *
 * Sends HTTP POST request to /v1/admin/auth/register route
 *
 * @param {string} email
 * @param {string} password
 * @param {string} nameFirst
 * @param {string} nameLast
 *
 * @returns {RequestResult}
 */
export function reqAuthRegister(email: string, password: string, nameFirst: string, nameLast: string): RequestResult {
  const res = request('POST' as HttpVerb, SERVER_URL + PATH_AUTH_REGISTER, { json: { email, password, nameFirst, nameLast } });

  return {
    body: JSON.parse(res.body.toString()),
    statusCode: res.statusCode
  };
}

/**
 * Wrapper for adminAuthLogin function
 *
 * Sends HTTP POST request to /v1/admin/auth/login route
 *
 * @param {string} email
 * @param {string} password
 *
 * @returns {RequestResult}
 */
export function reqAuthLogin(email: string, password: string): RequestResult {
  const res = request('POST' as HttpVerb, SERVER_URL + PATH_AUTH_LOGIN, { json: { email, password } });

  return {
    body: JSON.parse(res.body.toString()),
    statusCode: res.statusCode
  };
}

/**
 * Wrapper for adminAuthLogin related function (new Iteration-2 requirement)
 *
 * Sends HTTP POST request to /v1/admin/auth/logout route
 *
 * @param {string} session - The session string for authentication
 *
 * @returns {RequestResult}
 */
export function reqAuthLogout(session: string): RequestResult {
  const res = request('POST' as HttpVerb, SERVER_URL + PATH_AUTH_LOGOUT, { headers: { session } });

  return {
    body: JSON.parse(res.body.toString()),
    statusCode: res.statusCode
  };
}

/**
 * Wrapper for adminUserDetails function
 *
 * Sends HTTP GET request to /v1/admin/user/details route
 *
 * @param {string} session - The session string for authentication
 *
 * @returns {RequestResult}
 */
export function reqUserDetails(session: string): RequestResult {
  const res = request('GET' as HttpVerb, SERVER_URL + PATH_USER_DETAILS, { headers: { session } });

  return {
    body: JSON.parse(res.body.toString()),
    statusCode: res.statusCode
  };
}

/**
 * Wrapper for adminUserDetailsUpdate function
 *
 * Sends HTTP PUT request to /v1/admin/user/details route
 *
 * @param {string} session - The session string for authentication
 * @param {string} email
 * @param {string} nameFirst
 * @param {string} nameLast
 *
 * @returns {RequestResult}
 */
export function reqUserDetailsUpdate(session: string, email: string, nameFirst: string, nameLast: string): RequestResult {
  const res = request('PUT' as HttpVerb, SERVER_URL + PATH_USER_DETAILS, { headers: { session }, json: { email, nameFirst, nameLast } });

  return {
    body: JSON.parse(res.body.toString()),
    statusCode: res.statusCode
  };
}

/**
 * Wrapper for adminUserPasswordUpdate function
 *
 * Sends HTTP PUT request to /v1/admin/user/password route
 *
 * @param {string} session - The session string for authentication
 * @param {string} oldPassword
 * @param {string} newPassword
 *
 * @returns {RequestResult}
 */
export function reqUserPasswordUpdate(session: string, oldPassword: string, newPassword: string): RequestResult {
  const res = request('PUT' as HttpVerb, SERVER_URL + PATH_USER_PASSWORD, { headers: { session }, json: { oldPassword, newPassword } });

  return {
    body: JSON.parse(res.body.toString()),
    statusCode: res.statusCode
  };
}

/**
 * Wrapper for adminQuizList function
 *
 * Sends HTTP GET request to /v1/admin/quiz/list route
 *
 * @param {string} session - The session string for authentication
 *
 * @returns {RequestResult}
 */
export function reqQuizList(session: string): RequestResult {
  const res = request('GET' as HttpVerb, SERVER_URL + PATH_QUIZ_LIST, { headers: { session } });

  return {
    body: JSON.parse(res.body.toString()),
    statusCode: res.statusCode
  };
}

/**
 * Wrapper for adminQuizCreate function
 *
 * Sends HTTP POST request to /v1/admin/quiz route
 *
 * @param {string} session - The session string for authentication
 * @param {string} name
 * @param {string} description
 *
 * @returns {RequestResult}
 */
export function reqQuizCreate(session: string, name: string, description: string): RequestResult {
  const res = request('POST' as HttpVerb, SERVER_URL + PATH_QUIZ, { headers: { session }, json: { name, description } });

  return {
    body: JSON.parse(res.body.toString()),
    statusCode: res.statusCode
  };
}

/**
 * Wrapper for adminQuizRemove function
 *
 * Sends HTTP DELETE request to /v1/admin/quiz/:quizid route
 *
 * @param {string} session - The session string for authentication
 * @param {number} quizId - The ID of the quiz to remove
 *
 * @returns {RequestResult}
 */
export function reqQuizRemove(session: string, quizId: number): RequestResult {
  const res = request('DELETE' as HttpVerb, `${SERVER_URL}${PATH_QUIZ_V2}/${quizId}`, { headers: { session } });

  return {
    body: JSON.parse(res.body.toString()),
    statusCode: res.statusCode
  };
}

/**
 * Wrapper for adminQuizInfo function
 *
 * Sends HTTP GET request to /v1/admin/quiz/:quizid route
 *
 * @param {string} session - The session string for authentication
 * @param {number} quizId - The ID of the quiz to get info for
 *
 * @returns {RequestResult}
 */
export function reqQuizInfo(session: string, quizId: number): RequestResult {
  const res = request('GET' as HttpVerb, `${SERVER_URL}${PATH_QUIZ}/${quizId}`, { headers: { session } });

  return {
    body: JSON.parse(res.body.toString()),
    statusCode: res.statusCode
  };
}

/**
 * Wrapper for adminQuizNameUpdate function
 *
 * Sends HTTP PUT request to /v1/admin/quiz/:quizid/name route
 *
 * @param {string} session - The session string for authentication
 * @param {number} quizId - The ID of the quiz to update
 * @param {string} name - The new name for the quiz
 *
 * @returns {RequestResult}
 */
export function reqQuizNameUpdate(session: string, quizId: number, name: string): RequestResult {
  const res = request('PUT' as HttpVerb, `${SERVER_URL}${PATH_QUIZ}/${quizId}/name`, { headers: { session }, json: { name } });

  return {
    body: JSON.parse(res.body.toString()),
    statusCode: res.statusCode
  };
}

/**
 * Wrapper for adminQuizDescriptionUpdate function
 *
 * Sends HTTP PUT request to /v1/admin/quiz/:quizid/description route
 *
 * @param {string} session - The session string for authentication
 * @param {number} quizId - The ID of the quiz to update
 * @param {string} description - The new description for the quiz
 *
 * @returns {RequestResult}
 */
export function reqQuizDescriptionUpdate(session: string, quizId: number, description: string): RequestResult {
  const res = request('PUT' as HttpVerb, `${SERVER_URL}${PATH_QUIZ}/${quizId}/description`, { headers: { session }, json: { description } });

  return {
    body: JSON.parse(res.body.toString()),
    statusCode: res.statusCode
  };
}

/**
 * Wrapper for updating quiz thumbnail (new Iteration-2 requirement)
 *
 * Sends HTTP PUT request to /v1/admin/quiz/:quizid/thumbnail route
 *
 * @param {string} session - The session string for authentication
 * @param {number} quizId - The ID of the quiz to update
 * @param {string} thumbnailUrl - The new thumbnail URL for the quiz
 *
 * @returns {RequestResult}
 */
export function reqQuizThumbnailUpdate(session: string, quizId: number, thumbnailUrl: string): RequestResult {
  const res = request('PUT' as HttpVerb, `${SERVER_URL}${PATH_QUIZ}/${quizId}/thumbnail`, { headers: { session }, json: { thumbnailUrl } });

  return {
    body: JSON.parse(res.body.toString()),
    statusCode: res.statusCode
  };
}

/**
 * Wrapper for creating a quiz question (new Iteration-2 requirement)
 *
 * Sends HTTP POST request to /v1/admin/quiz/:quizid/question route
 *
 * @param {string} session - The session string for authentication
 * @param {number} quizId - The ID of the quiz to add a question to
 * @param {object} questionBody - The details of the question to be created
 *
 * @returns {RequestResult}
 */
export function reqQuizQuestionCreate(session: string, quizId: number, questionBody: object): RequestResult {
  const res = request('POST' as HttpVerb, `${SERVER_URL}${PATH_QUIZ}/${quizId}/question`, { headers: { session }, json: { questionBody } });

  return {
    body: JSON.parse(res.body.toString()),
    statusCode: res.statusCode
  };
}

/**
 * Wrapper for updating a quiz question (new Iteration-2 requirement)
 *
 * Sends HTTP PUT request to /v1/admin/quiz/:quizid/question/:questionid route
 *
 * @param {string} session - The session string for authentication
 * @param {number} quizId - The ID of the quiz
 * @param {number} questionId - The ID of the question to update
 * @param {object} questionBody - The new details for the question
 *
 * @returns {RequestResult}
 */
export function reqQuizQuestionUpdate(session: string, quizId: number, questionId: number, questionBody: object): RequestResult {
  const res = request('PUT' as HttpVerb, `${SERVER_URL}${PATH_QUIZ}/${quizId}/question/${questionId}`, { headers: { session }, json: { questionBody } });

  return {
    body: JSON.parse(res.body.toString()),
    statusCode: res.statusCode
  };
}

/**
 * Wrapper for deleting a quiz question (new Iteration-2 requirement)
 *
 * Sends HTTP DELETE request to /v2/admin/quiz/:quizid/question/:questionid route
 *
 * @param {string} session - The session string for authentication
 * @param {number} quizId - The ID of the quiz
 * @param {number} questionId - The ID of the question to delete
 *
 * @returns {RequestResult}
 */
export function reqQuizQuestionRemove(session: string, quizId: number, questionId: number): RequestResult {
  const res = request('DELETE' as HttpVerb, `${SERVER_URL}${PATH_QUIZ_V2}/${quizId}/question/${questionId}`, { headers: { session } });

  return {
    body: JSON.parse(res.body.toString()),
    statusCode: res.statusCode
  };
}

/**
 * Wrapper for starting a new game for a quiz (Iteration 3)
 *
 * Sends HTTP POST request to /v1/admin/quiz/:quizid/game/start route
 *
 * @param {string} session - The session string for authentication
 * @param {number} quizId - The ID of the quiz to start a game for
 * @param {object} body - The request body containing autoStartNum
 *
 * @returns {RequestResult}
 */
export function reqQuizGameStart(session: string, quizId: number, body: { autoStartNum: number }): RequestResult {
  const res = request('POST' as HttpVerb, `${SERVER_URL}${PATH_QUIZ}/${quizId}/game/start`, { headers: { session }, json: body });

  return {
    body: JSON.parse(res.body.toString()),
    statusCode: res.statusCode,
  };
}

/**
 * Wrapper for viewing active/inactive games for a quiz
 *
 * Sends HTTP GET request to /v1/admin/quiz/:quizid/games
 *
 * @param {string} session - The session string for authentication
 * @param {number} quizId - The ID of the quiz
 *
 * @returns {RequestResult}
 */
export function reqQuizGameList(session: string, quizId: number): RequestResult {
  const res = request('GET' as HttpVerb, `${SERVER_URL}${PATH_QUIZ}/${quizId}/games`, { headers: { session } });

  return {
    body: JSON.parse(res.body.toString()),
    statusCode: res.statusCode,
  };
}

/**
 * Wrapper for updating a quiz game's state
 *
 * Sends HTTP PUT request to /v1/admin/quiz/:quizid/game/:gameid
 *
 * @param {string} session - The session string for authentication
 * @param {number} quizId - The ID of the quiz
 * @param {number} gameId - The ID of the game
 * @param {string} action - The action to perform (e.g., 'NEXT_QUESTION')
 *
 * @returns {RequestResult}
 */
export function reqQuizGameStateUpdate(session: string, quizId: number, gameId: number, action: string): RequestResult {
  const res = request('PUT' as HttpVerb, `${SERVER_URL}${PATH_QUIZ}/${quizId}/game/${gameId}`, { headers: { session }, json: { action } });

  return {
    body: JSON.parse(res.body.toString()),
    statusCode: res.statusCode,
  };
}

/**
 * Wrapper for getting the status of a quiz game
 *
 * Sends HTTP GET request to /v1/admin/quiz/:quizid/game/:gameid
 *
 * @param {string} session - The session string for authentication
 * @param {number} quizId - The ID of the quiz
 * @param {number} gameId - The ID of the game
 *
 * @returns {RequestResult}
 */
export function reqQuizGameInfo(session: string, quizId: number, gameId: number): RequestResult {
  const res = request('GET' as HttpVerb, `${SERVER_URL}${PATH_QUIZ}/${quizId}/game/${gameId}`, { headers: { session } });

  return {
    body: JSON.parse(res.body.toString()),
    statusCode: res.statusCode,
  };
}

/**
 * Wrapper for getting final results for a quiz game
 *
 * Sends HTTP GET request to /v1/admin/quiz/:quizid/game/:gameid/results route
 *
 * @param {string} session - The session string for authentication
 * @param {number} quizId - The ID of the quiz
 * @param {number} gameId - The ID of the game
 *
 * @returns {RequestResult}
 */
export function reqQuizGameResults(session: string, quizId: number, gameId: number): RequestResult {
  const res = request('GET' as HttpVerb, `${SERVER_URL}${PATH_QUIZ}/${quizId}/game/${gameId}/results`, { headers: { session } });

  return {
    body: JSON.parse(res.body.toString()),
    statusCode: res.statusCode,
  };
}

/**
 * Wrapper for a guest player to join a game
 *
 * Sends HTTP POST request to /v1/player/join
 *
 * @param {number} gameId - The ID of the game to join
 * @param {string} playerName - The name of the player
 *
 * @returns {RequestResult}
 */
export function reqPlayerJoin(gameId: number, playerName: string): RequestResult {
  const res = request('POST' as HttpVerb, SERVER_URL + PATH_PLAYER_JOIN, { json: { gameId, playerName } });

  return {
    body: JSON.parse(res.body.toString()),
    statusCode: res.statusCode,
  };
}

/**
 * Wrapper for getting the status of a guest player
 *
 * Sends HTTP GET request to /v1/player/:playerid
 *
 * @param {number} playerId - The ID of the player
 *
 * @returns {RequestResult}
 */
export function reqPlayerInfo(playerId: number): RequestResult {
  const res = request('GET' as HttpVerb, `${SERVER_URL}${PATH_PLAYER}/${playerId}`, {});

  return {
    body: JSON.parse(res.body.toString()),
    statusCode: res.statusCode,
  };
}

/**
 * Wrapper for getting current question info for a player
 *
 * Sends HTTP GET request to /v1/player/:playerid/question/:questionposition
 *
 * @param {number} playerId - The ID of the player
 * @param {number} questionPosition - The position of the question (starts at 1)
 *
 * @returns {RequestResult}
 */
export function reqPlayerQuestionInfo(playerId: number, questionPosition: number): RequestResult {
  const res = request('GET' as HttpVerb, `${SERVER_URL}${PATH_PLAYER}/${playerId}/question/${questionPosition}`, {});

  return {
    body: JSON.parse(res.body.toString()),
    statusCode: res.statusCode,
  };
}

/**
 * Wrapper for a player submitting answers to a question
 *
 * Sends HTTP PUT request to /v1/player/:playerid/question/:questionposition/answer
 *
 * @param {number} playerId - The ID of the player
 * @param {number} questionPosition - The position of the question (starts at 1)
 * @param {number[]} answerIds - An array of selected answer IDs
 *
 * @returns {RequestResult}
 */
export function reqPlayerSubmitAnswer(playerId: number, questionPosition: number, answerIds: number[]): RequestResult {
  const res = request('PUT' as HttpVerb, `${SERVER_URL}${PATH_PLAYER}/${playerId}/question/${questionPosition}/answer`, { json: { answerIds } });

  return {
    body: JSON.parse(res.body.toString()),
    statusCode: res.statusCode,
  };
}

/**
 * Wrapper for getting the results for a specific question for a player
 *
 * Sends HTTP GET request to /v1/player/:playerid/question/:questionposition/results
 *
 * @param {number} playerId - The ID of the player
 * @param {number} questionPosition - The position of the question (starts at 1)
 *
 * @returns {RequestResult}
 */
export function reqPlayerQuestionResults(playerId: number, questionPosition: number): RequestResult {
  const res = request('GET' as HttpVerb, `${SERVER_URL}${PATH_PLAYER}/${playerId}/question/${questionPosition}/results`, {});

  return {
    body: JSON.parse(res.body.toString()),
    statusCode: res.statusCode,
  };
}

/**
 * Wrapper for getting the final results for a game for a player
 *
 * Sends HTTP GET request to /v1/player/:playerid/results
 *
 * @param {number} playerId - The ID of the player
 *
 * @returns {RequestResult}
 */
export function reqPlayerResults(playerId: number): RequestResult {
  const res = request('GET' as HttpVerb, `${SERVER_URL}${PATH_PLAYER}/${playerId}/results`, {});

  return {
    body: JSON.parse(res.body.toString()),
    statusCode: res.statusCode
  };
}

/**
 * Wrapper for getting final results for a quiz game
 *
 * Sends HTTP GET request to /v1/admin/quiz/:quizid/game/:gameid/results route
 *
 * @param {string} session - The session string for authentication
 * @param {number} quizId - The ID of the quiz
 * @param {number} gameId - The ID of the game
 *
 * @returns {RequestResult}
 */
export function reqGameResults(session: string, quizId: number, gameId: number): RequestResult {
  const res = request('GET' as HttpVerb, SERVER_URL + PATH_QUIZ + '/' + quizId.toString() + '/game/' + gameId.toString() + '/results', { headers: { session } });

  return {
    body: JSON.parse(res.body.toString()),
    statusCode: res.statusCode
  };
}

/**
 * Generic wrapper for making HTTP requests to any route
 *
 * Useful for testing non-existent routes or custom endpoints
 *
 * @param {string} method - The HTTP method (GET, POST, PUT, DELETE, etc.)
 * @param {string} path - The path to request (e.g., '/v1/nonexistent/route')
 * @param {object} options - Optional request options (headers, body, json, etc.)
 *
 * @returns {RequestResult}
 */
export function reqGeneric(method: string, path: string, options: object = {}): RequestResult {
  const res = request(method as HttpVerb, SERVER_URL + path, options);

  return {
    body: JSON.parse(res.body.toString()),
    statusCode: res.statusCode
  };
}

/**
 * Generic wrapper for making HTTP requests that return non-JSON responses (HTML, etc.)
 *
 * Useful for testing redirects or endpoints that return HTML
 *
 * @param {string} method - The HTTP method (GET, POST, PUT, DELETE, etc.)
 * @param {string} path - The path to request (e.g., '/')
 * @param {object} options - Optional request options (headers, body, json, etc.)
 *
 * @returns {RequestResult}
 */
export function reqGenericRaw(method: string, path: string, options: object = {}): RequestResult {
  const res = request(method as HttpVerb, SERVER_URL + path, options);

  return {
    body: res.body.toString(),
    statusCode: res.statusCode
  };
}
