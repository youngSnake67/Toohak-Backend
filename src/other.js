import { getData } from './dataStore.js'

/**
 * Resets the application state back to its initial state.
 * 
 * This function clears all stored users, quizzes and resets the quiz ID counter.
 * 
 * @returns {object} - returns an empty object to indicate successful reset.
 */
function clear() {
  // Fetch data from dataStore.js
  const data = getData();

  // Reset to original empty data structure
  data.users = [];
  data.quizzes = [];
  data.quizIdCounter = 0;

  return {};
}

export { clear };