import { getData } from "./dataStore.js"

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
    let data = getData();

    //check if the user exists
    const user = data.users.find(currUser => currUser.userId === userId);
    if (!user) {
      return {
        error: 'UNAUTHORISED', 
        message: 'No user was found with that Id'
      }
    }
    // check if the quiz name has any special characters
    let hasInvalidChar = /[^a-zA-Z0-9 ]/.test(name);
    if (hasInvalidChar) {
      return {
        error: 'INVALID_QUIZ_NAME',
        message: 'Only use alphanumeric characters and space in the name'
      }
    }
    // ensure quiz exists
    const quiz = data.quizzes.find(currQuiz => currQuiz.quizId === quizId);
    if (!quiz) {
      return {
        error: 'INVALID_QUIZ_ID', 
        message: 'Could not find that quiz'
      }
    };
    
    // check if the quiz belongs to the given user
    if (quiz.ownerId !== userId) {
      return {
        error: 'INVALID_QUIZ_ID',
        message: 'The quiz does not belong to this user'
      }
    };

    // check that the new quiz name does not already exist in the user's quizzes
    const existingName = data.quizzes.find(
      aQuiz => aQuiz.name === name && 
      aQuiz.ownerId === userId &&
      aQuiz.quizId !== quizId
    );

    if (existingName) {
      return {
        error: 'DUPLICATE_QUIZ_NAME',
        message: 'This name is already taken by another quiz owned by the same user'
      }
    }
    
    // check that the new quiz name is the correct length
    if (name.length < 3 || name.length > 30) {
      return {
        error: 'INVALID_QUIZ_NAME',
        message: 'The new quiz name must be between 3 to 30 characters long inclusive'
      }
    }

    // update quiz name and time of last edit.
    quiz.name = name;
    quiz.timeLastEdited = Math.floor(Date.now()/1000);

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
    return {
        quizId: 2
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

export { adminQuizNameUpdate };