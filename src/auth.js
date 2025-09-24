/**
  * <Returns details about a user given their userId>
  *
  * @param {number} userId - The unique ID of the user
  *
  * @returns {object} - Object containing a user object with:
  * @returns {number} - userId - The user's ID
  * @returns {string} - name - The user's full name (first and last)
  * @returns {string} - email - The user's email
  * @returns {number} - numSuccessfulLogins - Number of successful logins
  * @returns {number} - numFailedPasswordsSinceLastLogin - Number of failed password attempts since last login
*/

function adminUserDetails( userId ) {
    return {
        user: {
            userId: 1,
            name: 'Hayden Smith',
            email: 'hayden.smith@unsw.edu.au',
            numSuccessfulLogins: 3,
            numFailedPasswordsSinceLastLogin: 1,
        }
    };
}