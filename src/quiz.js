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