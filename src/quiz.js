import { getData } from './dataStore';

/**
  * Updates the name of the quiz with the given quizId
  *
  * @param {number} userId - user numeric identifier
  * @param {number} quizId - quiz numeric identifier
  * @param {string} name - the new name of the quiz
  *
  * @returns {object} - empty object
*/

function adminQuizNameUpdate(userId, quizId, name) {
    return {};
}

/** 
  * Takes a quiz and deletes it permanently
  *
  * @param {number} userId - the identifier for the user
  * @param {number} quizId - the identifier for the quiz
  *
  * @returns {object} - an empty object
*/

function adminQuizRemove(userId, quizId) { 
  return {};
}

/** 
  * Given basic details about a new quiz, create one for the logged in user.
  *
  * @param {number} userId - The unique identifier of the logged in user
  * @param {string} name - The name of the quiz
  * @param {string} description - The description of the quiz
  *
  * @returns {object} - Returns the quizId value of the newly created quiz
*/
function adminQuizCreate(userId, name, description) {
  // Fetch data for users and quizzes in dataStore
  const data = getData();
  const userData = getData().users;
  const quizData = getData().quizzes;

  // Check if the user with the given userId exists
  const user = userData.find(user => user.userId === userId);

  // Error handling for UNAUTHORISED user
  if (!user) {
    return {
      error: 'UNAUTHORISED',
      message: 'userId is not a valid user.'
    };
  }

  // Error handling for INVALID_QUIZ_NAME
  if (name.length < 3 || name.length > 30) {
    return {
      error: 'INVALID_QUIZ_NAME',
      message: 'Name is either less than 3 characters long or more than 30 characters long.'
    };
  }
  else if (!/^[a-zA-Z0-9 ]+$/.test(name)) {
    return {
      error: 'INVALID_QUIZ_NAME',
      message: 'Name contains invalid characters. Valid characters are alphanumeric and spaces.'
    };
  }

  // Error handling DUPLICATE_QUIZ_NAME
  const isDuplicate = quizData.some(quiz => quiz.ownerId === userId && quiz.name === name);
  if (isDuplicate) {
    return {
      error: 'DUPLICATE_QUIZ_NAME',
      message: 'Name is already used by the current logged in user for another quiz.'
    };
  }

  // Error handling INVALID_DESCRIPTION
  if (description.length > 100) {
    return {
      error: 'INVALID_DESCRIPTION',
      message: 'Description is more than 100 characters in length (note: empty strings are OK).'
    };
  }

  // Main function logic for creating a new quiz

  // Calculate the quizIndex for the new unique quizId
  const quizIndex = data.quizIdCounter;

  // Get the current Unix timestamp in seconds
  const createdTimestamp = Math.floor(Date.now() / 1000);

  // Create new quiz object
  const newQuiz = {
    quizId: quizIndex,
    ownerId: userId,
    name: name,
    description: description,
    timeCreated: createdTimestamp,
    timeLastEdited: createdTimestamp,
  };

  // Update dataStore quizzes and quizIdTracker
  quizData.push(newQuiz);
  data.quizIdCounter += 1;

  // Return the new quizId
  return {
      quizId: quizIndex
  };
}

/**
  * Returns a list of all the quizzes the current user owns.
  *
  * @param {number} userId - A numeric identifier for the user
  *
  * @returns {object} quizzes - An object which contains the list of quizzes of the user, each including the quizId and name
*/

function adminQuizList(userId) {
    return {
        quizzes: [
            {
                quizId: 1,
                name: 'My Quiz',
            }
        ]
    };
}

/** 
  * Retrieves all relevant information about a quiz for a given user
  *
  * @param {number} userId - The unique ID of the user requesting the quiz info
  * @param {number} quizId - The unique ID of the quiz
  *
  * @returns {object} - Object containing quiz details:
  * @returns {number} - quizId - The ID of the quiz
  * @returns {string} - name - The name of the quiz
  * @returns {number} - timeCreated - The timestamp when the quiz was created
  * @returns {number} - timeLastEdited - The timestamp when the quiz was last edited
  * @returns {string} - description - The description of the quiz
*/

function adminQuizInfo(userId, quizId) {
    return {
        quizId: 1,
        name: 'My Quiz',
        timeCreated: 1683125870,
        timeLastEdited: 1683125871,
        description: 'This is my quiz',
    };
}

/**
  * Updates the description of the relevant quiz.
  *
  * @param {number} userId - The unique identifier for the user.
  * @param {number} quizId - The unique identifier for the quiz.
  * @param {string} description - The new description for the quiz.
  *
  * @returns {object} - Returns an empty object.
*/
function adminQuizDescriptionUpdate(userId, quizId, description) {
    return {};
}

export { adminQuizNameUpdate, adminQuizRemove, adminQuizCreate, adminQuizList, adminQuizInfo, adminQuizDescriptionUpdate };