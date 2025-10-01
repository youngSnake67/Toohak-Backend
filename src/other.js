import {getData} from "./dataStore.js"


/**
  * This function resets the state of application back
  * to the start
  * 
  * @returns {object} - returns empty object
*/
export function clear() {
  
  //store data object
  const data = getData();

  //loop through each key in data object
  for (let key in data) {

    //remove that property from data
    delete store[key];
  }

  return {};
}
