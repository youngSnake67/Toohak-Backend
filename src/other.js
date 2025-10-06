import {getData} from "./dataStore.js"


/**
  * This function resets the state of application back
  * to the start
  * 
  * @returns {object} - returns empty object
*/
function clear() {
  
  const data = getData();

  //revert back to original data structure
  data.users = [];
  data.quizzes = [];
  data.quizIdCounter = 0;

  return {};
}


export { clear };