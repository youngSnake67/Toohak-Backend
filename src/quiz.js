/**
  * Returns a list of all the quizzes the user currently owns.
  *
  * @param {integer} userId - description of paramter
  * ...
  *
  * @returns {object} quizzes - A quiz list with the name of each quiz (string) and the quizId (integer) of each
*/

function adminQuizList(userId) {
    return {
        quizzes: [
            {
                quizId: 1,
                name: 'My Quiz',
            }
        ]
    }
}