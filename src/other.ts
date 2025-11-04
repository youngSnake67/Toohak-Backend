import fs from 'fs';
import { getData } from './dataStore';
import { DataStore, EmptyObject } from './interfaces';
import path from 'path';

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
  data.quizIdCounter = 0;
  data.questionIdCounter = 0;
  data.answerIdCounter = 0;

  return {};
}

function saveData(data: DataStore): EmptyObject {
  const save = JSON.stringify(data, null, 2);
  const path = 'dataStore.json';
  fs.writeFileSync(path, save, 'utf-8');
  return {};
}

function loadData(newData: DataStore): EmptyObject {
  const path = 'dataStore.json';
  const data = fs.readFileSync(path, 'utf-8');
  const loadedState = JSON.parse(data);

  Object.assign(newData, loadedState);
  return {};
}
export { clear, saveData, loadData };
