import { adminAuthRegister } from '../auth';
import { adminQuizCreate, adminQuizList } from '../quiz';
import { clear } from '../other';
import { getUserIdFromSession } from '../sessions';
import { AuthSuccess } from '../interfaces';

// Test variables
const VALID_EMAIL = 'test@example.com';
const VALID_PASSWORD = 'Password123';
const VALID_NAME_FIRST = 'John';
const VALID_NAME_LAST = 'Smith';

describe('Tests for clear function', () => {
  describe('Success cases', () => {
    // Test that the function returns an empty object on a successful call
    test('Clear returns {} when called', () => {
      const result = clear();
      expect(result).toStrictEqual({});
    });

    // Test that clear works as expected after data has been added to the system
    test('Clear works successfully after registering user and creating quiz', () => {
      const user = adminAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_NAME_FIRST, VALID_NAME_LAST) as AuthSuccess;
      expect(user).toStrictEqual({ session: expect.any(String) });
      const userId = getUserIdFromSession(user.session) as number;

      const quiz = adminQuizCreate(userId, 'Test', 'Do we got this?');
      expect(quiz).toStrictEqual({ quizId: expect.any(Number) });

      // The clear function should still return an empty object
      expect(clear()).toStrictEqual({});
    });

    // Test that clear can be called multiple times in a row without causing an error
    test('Clear is able to be called multiple times without error', () => {
      clear();
      expect(clear()).toStrictEqual({});
    });
  });

  describe('Side effect cases', () => {
    // Test the primary side effect of clear() by checking if user data is actually removed
    test('After clear, quizzes list is empty for user', () => {
      // Create a user and a quiz
      const user = adminAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_NAME_FIRST, VALID_NAME_LAST) as AuthSuccess;
      const userId = getUserIdFromSession(user.session) as number;
      adminQuizCreate(userId, 'Test', 'Do we got this?');

      // Clear all data from the application
      clear();

      // Re-register the same user, as the original was deleted by clear()
      const newUser = adminAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_NAME_FIRST, VALID_NAME_LAST) as AuthSuccess;
      const newUserId = getUserIdFromSession(newUser.session) as number;

      // Check that the re-registered user has no quizzes associated with them
      const quizzes = adminQuizList(newUserId);
      expect(quizzes).toStrictEqual({ quizzes: [] });
    });
  });
});
