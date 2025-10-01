import { adminAuthRegister } from '../auth.js';
import { adminQuizCreate } from '../quiz.js';
import { adminQuizInfo } from '../quiz.js';
import { clear } from '../other.js';

describe('adminQuizInfo', () => {

    // Reusable test data variables
    const validEmail = 'test@gmail.com';
    const validPassword = 'Password123#';
    const validFirstName = 'Mahd';
    const validLastName = 'Zahid';

    const validEmailUser1 = 'test1@gmail.com';
    const validFirstNameUser1 = 'George';
    const validLastNameUser1 = 'Jacob';
    const validEmailUser2 = 'test2@gmail.com';
    const validFirstNameUser2 = 'Hyder';
    const validLastNameUser2 = 'Shah';

    const quizName = 'Sample Quiz';
    const quizDescription = 'This is a sample quiz description';
    const quizName1 = 'Quiz 1';
    const quizDescription1 = 'Sample quiz 1 description';
    const quizName2 = 'Quiz 2';
    const quizDescription2 = 'Sample quiz 2 description';
    const quizDescriptionEmpty = '';

    // Reset the state of the application
    beforeEach(() => {
        clear();
    });

    // Successful cases
    test('Returns correct quiz info for a valid user and quiz', () => {
        const user = adminAuthRegister(validEmail, validPassword, validFirstName, validLastName);
        const quiz = adminQuizCreate(user.userId, quizName, quizDescription);

        const result = adminQuizInfo(user.userId, quiz.quizId);

        expect(result).toStrictEqual({
            quizId: quiz.quizId,
            name: quizName,
            timeCreated: expect.any(Number),
            timeLastEdited: expect.any(Number),
            description: quizDescription
        });
    });

    test('Returns correct quiz info even if description is empty', () => {
        const user = adminAuthRegister(validEmail, validPassword, validFirstName, validLastName);
        const quiz = adminQuizCreate(user.userId, quizName, quizDescriptionEmpty);

        const result = adminQuizInfo(user.userId, quiz.quizId);

        expect(result).toStrictEqual({
            quizId: quiz.quizId,
            name: quizName,
            timeCreated: expect.any(Number),
            timeLastEdited: expect.any(Number),
            description: quizDescriptionEmpty
        });
    });

    test('Multiple quizzes for same user can be retrieved correctly', () => {
        const user = adminAuthRegister(validEmail, validPassword, validFirstName, validLastName);
        const quiz1 = adminQuizCreate(user.userId, quizName1, quizDescription1);
        const quiz2 = adminQuizCreate(user.userId, quizName2, quizDescription2);

        const result1 = adminQuizInfo(user.userId, quiz1.quizId);
        const result2 = adminQuizInfo(user.userId, quiz2.quizId);

        expect(result1).toStrictEqual({
            quizId: quiz1.quizId,
            name: quizName1,
            timeCreated: expect.any(Number),
            timeLastEdited: expect.any(Number),
            description: quizDescription1
        });

        expect(result2).toStrictEqual({
            quizId: quiz2.quizId,
            name: quizName2,
            timeCreated: expect.any(Number),
            timeLastEdited: expect.any(Number),
            description: quizDescription2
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
        const user = adminAuthRegister(validEmail, validPassword, validFirstName, validLastName);

        const result = adminQuizInfo(user.userId, 9999);

        expect(result).toStrictEqual({
            error: 'INVALID_QUIZ_ID',
            message: expect.any(String),
        });
    });

    test('Returns error if quizId exists but is owned by another user', () => {
        const user1 = adminAuthRegister(validEmailUser1, validPassword, validFirstNameUser1, validLastNameUser1);
        const user2 = adminAuthRegister(validEmailUser2, validPassword, validFirstNameUser2, validLastNameUser2);
        const quiz = adminQuizCreate(user1.userId, quizName, quizDescription);

        const result = adminQuizInfo(user2.userId, quiz.quizId);

        expect(result).toStrictEqual({
            error: 'INVALID_QUIZ_ID',
            message: expect.any(String),
        });
    });
})