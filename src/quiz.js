/**
  * Returns a list of all the quizzes the user currently owns.
  *
  * @param {integer} userId - A numeric identifier for the user
  *
  * @returns {object} quizzes - A quiz list with the name of each quiz (string) and the quizId (integer) of each
  * @returns {string} name - The name of the quiz in the quizzes object
  * @returns {integer} quizId - The numeric identifier of the quiz in the quizzes object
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