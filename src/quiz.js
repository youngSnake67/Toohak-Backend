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