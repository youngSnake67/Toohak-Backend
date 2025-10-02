import { getData } from './dataStore.js';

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
    const data = getData();

    // Check userId is a valid user
    const user = data.users.find(u => u.userId === userId)
    if (!user) {
        return {
            error: 'UNAUTHORISED',
            message: 'userId is not valid'
        };
    }

    // Check quizId refers to a valid quiz
    const quiz = data.quizzes.find(q => q.quizId === quizId) 
    if (!quiz) {
        return {
            error: 'INVALID_QUIZ_ID',
            message: 'quizId does not refer to a valid quiz'
        };
    }

    // Check quizId refers to a quiz that this user owns
    if (quiz.ownerId !== userId) {
        return {
            error: 'INVALID_QUIZ_ID',
            message: 'quizId does not refer to a quiz that this user owns'
        };
    }

    // Success case
    return {
        quizId: quiz.quizId,
        name: quiz.name,
        timeCreated: quiz.timeCreated,
        timeLastEdited: quiz.timeLastEdited,
        description: quiz.description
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

export { adminQuizInfo };