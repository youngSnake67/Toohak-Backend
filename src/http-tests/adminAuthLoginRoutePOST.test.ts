import { reqAuthRegister, reqAuthLogin, reqClear, reqUserDetails } from './wrappers';
import { AuthSuccess, UserDetails } from '../interfaces';

// Test variables
const VALID_EMAIL = 'test@example.com';
const VALID_PASSWORD = 'Password123';
const VALID_NAME_FIRST = 'Cristiano';
const VALID_NAME_LAST = 'Ronaldo';

const VALID_EMAIL2 = 'second@example.com';
const VALID_PASSWORD2 = 'Password456';
const VALID_NAME_FIRST2 = 'Lionel';
const VALID_NAME_LAST2 = 'Pessi';

const VALID_EMAIL3 = 'ssizsevenecond@example.com';
const VALID_PASSWORD3 = 'Password456sixseven';
const VALID_NAME_FIRST3 = 'Lionelsix';
const VALID_NAME_LAST3 = 'Pessiseven';

const RANDOM_EMAIL = 'imadiff@example.com';
const RANDOM_PASSWORD = 'diffyPassword123';

describe('POST /v1/admin/auth/login: reqAuthLogin', () => {

  beforeEach(() => {
    // Clear all existing data
    reqClear();

    // Register first user for successful login tests
    reqAuthRegister(
      VALID_EMAIL,
      VALID_PASSWORD,
      VALID_NAME_FIRST,
      VALID_NAME_LAST
    );
		// Register second user for successful login tests
		reqAuthRegister(
      VALID_EMAIL2,
      VALID_PASSWORD2,
      VALID_NAME_FIRST2,
      VALID_NAME_LAST2
    );

  });

  describe('Success cases', () => {
    test('User can log in with correct email and password', () => {
      const res = reqAuthLogin(VALID_EMAIL, VALID_PASSWORD);

      // Success status
      expect(res.statusCode).toBe(200);

      // Response body should contain a session
      expect(res.body).toMatchObject({
        session: expect.any(String),
      });
    });

    test('Second user can also log in simultaneously with first user', () => {

        //login first user
        const res = reqAuthLogin(VALID_EMAIL, VALID_PASSWORD);
        const body = res.body as AuthSuccess;

				

				//login second user
        const res2 = reqAuthLogin(VALID_EMAIL2, VALID_PASSWORD2);
        const body2 = res2.body as AuthSuccess;

        // Success status for both users
        expect(res.statusCode).toBe(200);
        expect(res2.statusCode).toBe(200);

        // Response body should contain a session

        expect(body).toMatchObject({
            session: expect.any(String),
        });

        expect(body2).toMatchObject({
            session: expect.any(String),
        });
    
        // Ensure sessions are different
        expect(body.session).not.toBe(body2.session);
    });

    test('Multiple logins increment successful login count', () => {

			// reqAuthRegister(
			// 	VALID_EMAIL3,
			// 	VALID_PASSWORD3,
			// 	VALID_NAME_FIRST3,
			// 	VALID_NAME_LAST3
    	// );
			
      // First login
      const res = reqAuthLogin(VALID_EMAIL, VALID_PASSWORD);
      
      // Second login
      const res1 = reqAuthLogin(VALID_EMAIL, VALID_PASSWORD);


			//get the session based off of login
			const session = (res1.body as AuthSuccess).session;

      const details = reqUserDetails(session);

      const detailsBody = details.body as UserDetails;

      expect(details.statusCode).toBe(200);

      // registration + 2 logins
      expect(detailsBody.user.numSuccessfulLogins).toBe(3); 

    });
  
  });

  describe('Error cases', () => {
    test('Login fails if email does not exist', () => {

      const res = reqAuthLogin(RANDOM_EMAIL, VALID_PASSWORD);

      expect(res.statusCode).toBe(400);

      expect(res.body).toStrictEqual({
        error: 'INVALID_CREDENTIALS',
        message: expect.any(String),
      });

    });

    test('Login fails if password is incorrect', () => {
      const res = reqAuthLogin(VALID_EMAIL, RANDOM_PASSWORD);

      expect(res.statusCode).toBe(400);

      expect(res.body).toStrictEqual({
        error: 'INVALID_CREDENTIALS',
        message: expect.any(String),
      });

    });

    test('Login fails if both email and password are incorrect', () => {
      const res = reqAuthLogin(RANDOM_EMAIL, RANDOM_PASSWORD);

      expect(res.statusCode).toBe(400);

      expect(res.body).toStrictEqual({
        error: 'INVALID_CREDENTIALS',
        message: expect.any(String),
      });

    });


		test('Login fails for a user after clear', () => {

      const res1 = reqAuthLogin(VALID_EMAIL, VALID_PASSWORD);
      const session = (res1.body as AuthSuccess).session;

      reqClear();

      const res2 = reqAuthLogin(VALID_EMAIL, VALID_PASSWORD);
      expect(res2.statusCode).toBe(400);

      expect(res2.body).toStrictEqual({
        error: 'INVALID_CREDENTIALS',
        message: expect.any(String),
      });
			
    });


  });

});
