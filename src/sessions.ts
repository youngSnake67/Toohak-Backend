import { getData } from './dataStore';
import { DataStore } from './interfaces';
import crypto from 'crypto';
import { ToohakError } from './toohakError';
import { ERROR_TYPES, ERROR_MESSAGES } from './constants';

// Constants for ID generation for readability and easy modification
const SESSION_ID_NUM_BYTES = 16;
const SESSION_ID_ENCODING = 'hex';

/**
  * Validates a session ID and returns the associated user ID if the session is active
  *
  * @param {string} session - The session ID string
  *
  * @returns {number} - The user ID associated with the valid session
  * @returns {null} - When the session ID does not correspond to a valid, active session
*/
function getUserIdFromSession(session: string | undefined): number | null {
  const data: DataStore = getData();
  if (!session) {
    return null;
  }

  // Find the session with sessionId corresponding to the session parameter
  const sessionObject = data.sessions.find(s => s.sessionId === session);

  if (!sessionObject) {
    return null;
  }
  return sessionObject.userId;
}

/**
 * Removes a user session from the data store, effectively logging out the user.
 *
 * @param {string} session - The session ID string to remove.
 *
 * @returns {void} - no returns for thus function
 */
function removeSession(session: string) {
  // get data
  const data: DataStore = getData();

  // get index of the session
  const index = data.sessions.findIndex(ses => ses.sessionId === session);

  // if session exists at index get rid of it
  if (index !== -1) {
    data.sessions.splice(index, 1);
  }
}

/**
 * Validates a session token and returns the userId or throws an error if invalid.
 * Use this in route handlers to consistently validate session tokens.
 * 
 * @param {string | undefined} session - The session token from request header
 * @returns {number} The validated user ID
 * @throws {ToohakError} If session is missing or invalid
 */
function validateSession(session: string | undefined): number {
  const userId = getUserIdFromSession(session);
  if (userId === null) {
    throw new ToohakError(ERROR_TYPES.UNAUTHORISED, ERROR_MESSAGES.SESSION_INVALID);
  }
  return userId;
}

/**
  * A helper function that generates a cryptographically secure, random string
  * to be used as a session ID. The properties of the ID are controlled by
  * the constants.
  *
  * @returns {string} - A unique, hexadecimal string to be used as a session ID.
*/
function generateSessionId(): string {
  return crypto.randomBytes(SESSION_ID_NUM_BYTES).toString(SESSION_ID_ENCODING);
}

export { getUserIdFromSession, generateSessionId, removeSession, validateSession };
