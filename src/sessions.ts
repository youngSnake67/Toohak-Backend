import { getData } from './dataStore';
import { DataStore } from './interfaces';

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

export { getUserIdFromToken };