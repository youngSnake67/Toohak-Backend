import { adminAuthRegister } from '../auth.js';
import { adminQuizCreate } from '../quiz.js';
import { adminQuizInfo } from '../quiz.js';
import { clear } from '../other.js';

describe('adminQuizInfo', () => {

    // Reusable test data variables
    const VALID_EMAIL            = 'test@gmail.com';
    const VALID_PASSWORD         = 'Password123#';
    const VALID_FIRST_NAME       = 'Mahd';
    const VALID_LAST_NAME        = 'Zahid';

    const VALID_EMAIL_USER1      = 'test1@gmail.com';
    const VALID_FIRST_NAME_USER1 = 'George';
    const VALID_LAST_NAME_USER1  = 'Jacob';
    const VALID_EMAIL_USER2      = 'test2@gmail.com';
    const VALID_FIRST_NAME_USER2 = 'Hyder';
    const VALID_LAST_NAME_USER2  = 'Shah';

    const QUIZ_NAME              = 'Sample Quiz';
    const QUIZ_DESCRIPTION       = 'This is a sample quiz description';
    const QUIZ_NAME1             = 'Quiz 1';
    const QUIZ_DESCRIPTION1      = 'Sample quiz 1 description';
    const QUIZ_NAME2             = 'Quiz 2';
    const QUIZ_DESCRIPTION2      = 'Sample quiz 2 description';
    const QUIZ_DESCRIPTION_EMPTY = '';

    // Reset the state of the application
    beforeEach(() => {
        clear();
    });

    // Successful cases
    test('Returns correct quiz info for a valid user and quiz', () => {
        const user = adminAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_FIRST_NAME, VALID_LAST_NAME);
        const quiz = adminQuizCreate(user.userId, QUIZ_NAME, QUIZ_DESCRIPTION);

        const result = adminQuizInfo(user.userId, quiz.quizId);

        expect(result).toStrictEqual({
            quizId: quiz.quizId,
            name: QUIZ_NAME,
            timeCreated: expect.any(Number),
            timeLastEdited: expect.any(Number),
            description: QUIZ_DESCRIPTION
        });
    });

    test('Returns correct quiz info even if description is empty', () => {
        const user = adminAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_FIRST_NAME, VALID_LAST_NAME);
        const quiz = adminQuizCreate(user.userId, QUIZ_NAME, QUIZ_DESCRIPTION_EMPTY);

        const result = adminQuizInfo(user.userId, quiz.quizId);

        expect(result).toStrictEqual({
            quizId: quiz.quizId,
            name: QUIZ_NAME,
            timeCreated: expect.any(Number),
            timeLastEdited: expect.any(Number),
            description: QUIZ_DESCRIPTION_EMPTY
        });
    });

    test('Multiple quizzes for same user can be retrieved correctly', () => {
        const user = adminAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_FIRST_NAME, VALID_LAST_NAME);
        const quiz1 = adminQuizCreate(user.userId, QUIZ_NAME1, QUIZ_DESCRIPTION1);
        const quiz2 = adminQuizCreate(user.userId, QUIZ_NAME2, QUIZ_DESCRIPTION2);

        const result1 = adminQuizInfo(user.userId, quiz1.quizId);
        const result2 = adminQuizInfo(user.userId, quiz2.quizId);

        expect(result1).toStrictEqual({
            quizId: quiz1.quizId,
            name: QUIZ_NAME1,
            timeCreated: expect.any(Number),
            timeLastEdited: expect.any(Number),
            description: QUIZ_DESCRIPTION1
        });

        expect(result2).toStrictEqual({
            quizId: quiz2.quizId,
            name: QUIZ_NAME2,
            timeCreated: expect.any(Number),
            timeLastEdited: expect.any(Number),
            description: QUIZ_DESCRIPTION2
        });
    });

    // Error cases
    test('Returns error if userId is invalid/DNE', () => {
        const result = adminQuizInfo(9999, 1);

        expect(result).toStrictEqual({
            error: 'UNAUTHORISED',
            message: expect.any(String),
        });
    });

    test('Returns error if quizId is invalid/DNE', () => {
        const user = adminAuthRegister(VALID_EMAIL, VALID_PASSWORD, VALID_FIRST_NAME, VALID_LAST_NAME);

        const result = adminQuizInfo(user.userId, 9999);

        expect(result).toStrictEqual({
            error: 'INVALID_QUIZ_ID',
            message: expect.any(String),
        });
    });

    test('Returns error if quizId exists but is owned by another user', () => {
        const user1 = adminAuthRegister(VALID_EMAIL_USER1, VALID_PASSWORD, VALID_FIRST_NAME_USER1, VALID_LAST_NAME_USER1);
        const user2 = adminAuthRegister(VALID_EMAIL_USER2, VALID_PASSWORD, VALID_FIRST_NAME_USER2, VALID_LAST_NAME_USER2);
        const quiz = adminQuizCreate(user1.userId, QUIZ_NAME, QUIZ_DESCRIPTION);

        const result = adminQuizInfo(user2.userId, quiz.quizId);

        expect(result).toStrictEqual({
            error: 'INVALID_QUIZ_ID',
            message: expect.any(String),
        });
    });
})