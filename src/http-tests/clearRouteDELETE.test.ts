import { reqUserDetails, reqAuthRegister, reqAuthLogin, reqClear, reqQuizCreate, reqQuizList } from './wrappers';
import { AuthSuccess, UserDetails } from '../interfaces';

// Test variables
const VALID_EMAIL = 'test@example.com';
const VALID_PASSWORD = 'Password123';
const VALID_NAME_FIRST = 'John';
const VALID_NAME_LAST = 'Smith';

const VALID_EMAIL2 = 'imcool@example.com';
const VALID_PASSWORD2 = 'Coolboys123';
const VALID_NAME_FIRST2 = 'Bryan';
const VALID_NAME_LAST2 = 'Thaseues';

describe('DELETE /v1/clear: reqClear', () => {
  beforeEach(() => {
    reqClear();
  });
 
  describe('Success Cases', () => {
    test('Clear returns an empty object, when called with unpopulated users and quizzes', () => {

      const res = reqClear();

      //Success
      expect(res.statusCode).toBe(200);
      
      //expect the empty object as described in swagger file.
      expect(res.body).toStrictEqual({});
    });

    test('Clear can be called multiple times without error', () => {

      //called clear first time should expect it to be working fine
    	expect(reqClear().statusCode).toBe(200);

			//called clear second time with no intermediate steps and should still work
    	expect(reqClear().statusCode).toBe(200);

    });

    test('Clear removes users and invalidates sessions', () => {
      const regRes = reqAuthRegister(
        VALID_EMAIL,
        VALID_PASSWORD,
        VALID_NAME_FIRST,
        VALID_NAME_LAST
      );

			//get the session from the user who has been registered
      const session = (regRes.body as AuthSuccess).session;

			//clear all users
      reqClear();

      const detailsRes = reqUserDetails(session);
      expect(detailsRes.statusCode).toBe(401);

      expect(detailsRes.body).toStrictEqual({
        error: 'UNAUTHORISED',
        message: expect.any(String),
      });

    });

    test('Clear allows new users to register after clearing', () => {
			
			//register user 1
      reqAuthRegister(
        VALID_EMAIL,
        VALID_PASSWORD,
        VALID_NAME_FIRST,
        VALID_NAME_LAST
      );

			//clear
      reqClear();

			//register the same user as before. Should work since after clear everything should be reset
      const newReg = reqAuthRegister(
        VALID_EMAIL,
        VALID_PASSWORD,
        VALID_NAME_FIRST,
        VALID_NAME_LAST
      );

      expect(newReg.statusCode).toBe(200);
      expect(newReg.body).toMatchObject ({

				session: expect.any(String),
    		authUserId: expect.any(Number),

			});

    });
  });

  describe('Error Cases', () => {
    test('Sessions before clear are invalid after clear', () => {

      const regRes = reqAuthRegister(
        VALID_EMAIL,
        VALID_PASSWORD,
        VALID_NAME_FIRST,
        VALID_NAME_LAST
      );
      const session = (regRes.body as AuthSuccess).session;

      reqClear();

      const detailsRes = reqUserDetails(session);
      expect(detailsRes.statusCode).toBe(401);

      expect(detailsRes.body).toStrictEqual({
        error: 'UNAUTHORISED',
        message: expect.any(String),
      });

    });

  });

  describe('Side Effect Cases', () => {
		//just testing that this effects other functionality
    test('After clear, newly registered users have no quizzes', () => {
      const regRes = reqAuthRegister(
        VALID_EMAIL,
        VALID_PASSWORD,
        VALID_NAME_FIRST,
        VALID_NAME_LAST
      );

      const session = (regRes.body as AuthSuccess).session;

			//create quiz with seesion
      const quizRes = reqQuizCreate(session, 'Rando Quiz', 'A vert important quiz description');
      expect(quizRes.statusCode).toBe(200);

			//clear the quiz and user who made it
      reqClear();

			//register same user again
      const newReg = reqAuthRegister(
        VALID_EMAIL,
        VALID_PASSWORD,
        VALID_NAME_FIRST,
        VALID_NAME_LAST
      );

			//though same person diff session
      const newSession = (newReg.body as AuthSuccess).session;

			//even though same person since cleared lost everything before it
      const quizzes = reqQuizList(newSession);
      expect(quizzes.statusCode).toBe(200);
      expect(quizzes.body).toStrictEqual({ quizzes: [] });
    });

    test('Clear removes multiple users and quizzes', () => {

			//Register user 1
      const regOne = reqAuthRegister(
        VALID_EMAIL,
        VALID_PASSWORD,
        VALID_NAME_FIRST,
        VALID_NAME_LAST
      );

			//Add quiz for user 1
      const sessionOne = (regOne.body as AuthSuccess).session;
      reqQuizCreate(sessionOne, 'Quiz 1', 'Desc 1');

			//Register user 2
      const regTwo = reqAuthRegister(
        VALID_EMAIL2,
        VALID_PASSWORD2,
        VALID_NAME_FIRST2,
        VALID_NAME_LAST2
      );

			//Add quiz for user 2
      const sessionTwo = (regTwo.body as AuthSuccess).session;
      reqQuizCreate(sessionTwo, 'Quiz 2', 'Desc 2');

			//clear
      reqClear();

			//re register user 1 and 2

      const newRegOne = reqAuthRegister(
        VALID_EMAIL,
        VALID_PASSWORD,
        VALID_NAME_FIRST,
        VALID_NAME_LAST
      );

      const newRegTwo = reqAuthRegister(
        VALID_EMAIL2,
        VALID_PASSWORD2,
        VALID_NAME_FIRST2,
        VALID_NAME_LAST2
      );

			//get sessions of re registered users
      const newSessionOne = (newRegOne.body as AuthSuccess).session;
      const newSessionTwo = (newRegTwo.body as AuthSuccess).session;

			//Should be that their quizzes have been wiped
      expect(reqQuizList(newSessionOne).body).toStrictEqual({ quizzes: [] });
      expect(reqQuizList(newSessionTwo).body).toStrictEqual({ quizzes: [] });
    });
  });
});
