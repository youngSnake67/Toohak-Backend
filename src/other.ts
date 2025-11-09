import fs from 'fs';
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
  data.sessions = [];
  data.games = [];

  data.quizIdCounter = 0;
  data.questionIdCounter = 0;
  data.answerIdCounter = 0;
  data.gameIdCounter = 0;

  return {};
}

/**
 * Saves the current data object to dataStore.json for future loading.
 * Note: Timer objects (countdownTimer, questionTimer) are excluded from serialisation
 * as they are transient and should not be persisted.
 *
 * This function is called periodically to ensure data is saved and reusable for the next server start.
 *
 * @returns {EmptyObject} - returns an empty object to indicate a successful save.
 */
function saveData(): EmptyObject {
  const data = getData();

  // Custom replacer to exclude timer properties that can't be serialised
  const replacer = (key: string, value: unknown) => {
    // Skip timer properties as they contain circular references and are transient
    if (key === 'countdownTimer' || key === 'questionTimer') {
      return undefined;
    }
    return value;
  };

  // convert the data to write it in a json file.
  const save = JSON.stringify(data, replacer, 2);
  const path = 'dataStore.json';
  fs.writeFileSync(path, save, 'utf-8');

  return {};
}

/**
 * Loads the data from dataStore.json at server startup.
 *
 * The data is saved to the data object in dataStore.ts
 *
 * @returns {EmptyObject} - returns an empty object to indicate a successful load.
 */
function loadData(): EmptyObject {
  const path = 'dataStore.json';

  // If the file doesn't exist yet, create an empty one
  if (!fs.existsSync(path)) {
    const newData = getData();
    fs.writeFileSync(path, JSON.stringify(newData, null, 2), 'utf-8');
    return {};
  }

  // read data from dataStore.json
  const data = fs.readFileSync(path, 'utf-8');
  const loadedState = JSON.parse(data);
  const newData = getData();

  // overwrite the current data object with what's in dataStore.json
  Object.assign(newData, loadedState);
  return {};
}

export { clear, saveData, loadData };
