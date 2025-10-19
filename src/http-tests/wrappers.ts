import request from 'sync-request';
import config from '../config.json';
import { HttpVerb } from 'sync-request';

// Create constant for server url
const SERVER_URL = `${config.url}:${config.port}`;

// Create universal return type for typescript safety
// This is to prevent redundant creation of return type for EVERY wrapper
interface RequestResult { 
    body: any; 
    statusCode: number; 
};

/**
 * Wrapper for the clear() function
 * 
 * Sends HTTP DELETE request to /v1/clear route to reset application state
 * 
 * @returns {RequestResult}
 */
export function reqClear(): RequestResult {
  const res = request('DELETE' as HttpVerb, SERVER_URL + '/v1/clear', {});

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
  const res = request('POST' as HttpVerb, SERVER_URL + '/v1/admin/auth/register', { json: { email, password, nameFirst, nameLast } });
  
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
  const res = request('POST' as HttpVerb, SERVER_URL + '/v1/admin/auth/login', { json: { email, password } });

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
  const res = request('POST' as HttpVerb, SERVER_URL + '/v1/admin/auth/logout', { headers: { session } });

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
  const res = request('GET' as HttpVerb, SERVER_URL + '/v1/admin/user/details', { headers: { session } });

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
  const res = request('PUT' as HttpVerb, SERVER_URL + '/v1/admin/user/details', { headers: { session }, json: { email, nameFirst, nameLast } });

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
  const res = request('PUT' as HttpVerb, SERVER_URL + '/v1/admin/user/password', { headers: { session }, json: { oldPassword, newPassword } });
    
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
  const res = request('GET' as HttpVerb, SERVER_URL + '/v1/admin/quiz/list', { headers: { session } });
    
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
  const res = request('POST' as HttpVerb, SERVER_URL + '/v1/admin/quiz', { headers: { session }, json: { name, description } });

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
  const res = request('DELETE' as HttpVerb, SERVER_URL + '/v1/admin/quiz/' + quizId.toString(), { headers: { session } });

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
  const res = request('GET' as HttpVerb, SERVER_URL + '/v1/admin/quiz/' + quizId.toString(), { headers: { session } });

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
  const res = request('PUT' as HttpVerb, SERVER_URL + '/v1/admin/quiz/' + quizId.toString() + '/name', { headers: { session }, json: { name } });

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
  const res = request('PUT' as HttpVerb, SERVER_URL + '/v1/admin/quiz/' + quizId.toString() + '/description', { headers: { session }, json: { description } });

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
  const res = request('PUT' as HttpVerb, SERVER_URL + '/v1/admin/quiz/' + quizId.toString() + '/thumbnail', { headers: { session }, json: { thumbnailUrl } });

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
  const res = request('POST' as HttpVerb, SERVER_URL + '/v1/admin/quiz/' + quizId.toString() + '/question', { headers: { session }, json: { questionBody } });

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
  const res = request('PUT' as HttpVerb, SERVER_URL + '/v1/admin/quiz/' + quizId.toString() + '/question' + questionId.toString(), { headers: { session }, json: { questionBody } });

  return {
    body: JSON.parse(res.body.toString()),
    statusCode: res.statusCode
  };
}

/**
 * Wrapper for deleting a quiz question (new Iteration-2 requirement)
 * 
 * Sends HTTP DELETE request to /v1/admin/quiz/:quizid/question/:questionid route
 * 
 * @param {string} session - The session string for authentication
 * @param {number} quizId - The ID of the quiz
 * @param {number} questionId - The ID of the question to delete
 * 
 * @returns {RequestResult}
 */
export function reqQuizQuestionDelete(session: string, quizId: number, questionId: number): RequestResult {
  const res = request('DELETE' as HttpVerb, SERVER_URL + '/v1/admin/quiz/' + quizId.toString() + '/question' + questionId.toString(), { headers: { session } });

  return {
    body: JSON.parse(res.body.toString()),
    statusCode: res.statusCode
  };
}