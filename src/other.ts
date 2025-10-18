import { getData } from './dataStore';
import { DataStore, EmptyObject } from './interfaces';

/**
 * Resets the application state back to its initial state.
 *
 * This function clears all stored users, quizzes and resets the quiz ID counter.
 *
 * @returns {EmptyObject} - returns an empty object to indicate successful reset.
 */
function clear(): EmptyObject {
  // Fetch data from dataStore.ts
  const data: DataStore = getData();

  // Reset to original empty data structure
  data.users = [];
  data.quizzes = [];
  data.quizIdCounter = 0;
  data.sessions = [];

  return {};
}

export { clear };
