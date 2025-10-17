import { getData } from './dataStore';
import { DataStore } from './interfaces';
import crypto from 'crypto';

// Constants for token generation for readability and easy modification
const TOKEN_NUM_BYTES = 16;
const TOKEN_ENCODING = 'hex';

/**
  * Validates a session token and returns the associated user ID if the session is active
  *
  * @param {string} token - The session token string
  *
  * @returns {number} - The user ID associated with the valid session token
  * @returns {null} - When the token does not correspond to a valid, active session
*/
function getUserIdFromToken(token: string): number | null {
  const data: DataStore = getData();
  if (!token) {
    return null;
  }

  // Find the session with sessionId corresponding to token parameter
  const session = data.sessions.find(s => s.sessionId === token);

  if (!session) {
    return null;
  }
  return session.userId;
}

/**
  * A private helper function that generates a cryptographically secure, random string
  * to be used as a session token. The properties of the token are controlled by
  * the TOKEN_NUM_BYTES and TOKEN_ENCODING constants.
  *
  * @private
  *
  * @returns {string} - A unique, hexadecimal string to be used as a session token.
*/
function generateSessionToken(): string {
  return crypto.randomBytes(TOKEN_NUM_BYTES).toString(TOKEN_ENCODING);
}

export { getUserIdFromToken, generateSessionToken };

