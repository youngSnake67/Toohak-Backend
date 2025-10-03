import { adminQuizNameUpdate, adminQuizInfo } from "../quiz.js"
import { adminAuthRegister } from "../auth.js"
import { clear } from "../other.js"

const validEmail = 'funky.email@gmail.com';
const anotherValidEmail = 'cool.email@gmail.com';
const validPassword = '123';
const validUserName = 'Yuva';
const validUserLastName = 'N';

const quizName = 'Yuva quiz';
const quizName2 = 'Yuva quiz2';
const validDescription = 'a very nice description';
const nonExistentUserId = 1231231324;
const newName = 'A better name';
const noneExistentQuizId = 1234431342;
const overlyLongName = 'This quiz name is very much way too longgggg';
const tooShortName = 'ha';
const invalidQuizName = '#21 %31w';
const invalidQuizName2 = '543@!*';

describe('Tests for adminQuizNameUpdate', () => {
    let newUserId, newQuizId, secondQuizId, secondUserID;
    beforeEach(() => {
        clear();
        newUserId = adminAuthRegister(
            validEmail, 
            validPassword, 
            validUserName, 
            validUserLastName
        ).userId;

        newQuizId = adminQuizCreate(
            newUserId, 
            quizName,
            validDescription
        ).quizId;

        secondUserID = adminAuthRegister(
            anotherValidEmail, 
            validPassword, 
            validUserName, 
            validUserLastName
        ).userId;

        secondQuizId = adminQuizCreate(
            secondUserID, 
            quizName2,
            validDescription
        ).quizId;
    }); 

    describe('Success cases', () => {
        test('The function returns an empty object', () => {
            expect(adminQuizNameUpdate(newUserId, newQuizId, newName)).toStrictEqual({});
        });

        test('Updated name to "a better name"', () => {
            adminQuizNameUpdate(newUserId, newQuizId, newName);
            expect(adminQuizInfo(newUserId, newQuizId)).toStrictEqual({
                quizId: newQuizId,
                name: newName,
                timeCreated: expect.any(Number), 
                timeLastEdited: expect.any(Number),
                description: validDescription
            });
        });

        test('Updated to new name, then updated back to old name', () => {
            adminQuizNameUpdate(newUserId, newQuizId, newName);
            expect(adminQuizInfo(newUserId, newQuizId)).toStrictEqual({
                quizId: newQuizId,
                name: newName,
                timeCreated: expect.any(Number), 
                timeLastEdited: expect.any(Number),
                description: validDescription
            });
            adminQuizNameUpdate(newUserId, newQuizId, quizName);
            expect(adminQuizInfo(newUserId, newQuizId)).toStrictEqual({
                quizId: newQuizId,
                name: quizName,
                timeCreated: expect.any(Number), 
                timeLastEdited: expect.any(Number),
                description: validDescription
            });
        });
    });
    
    
    describe('Fail cases', () => {
        test('UserId does not exist', () => {
            expect(adminQuizNameUpdate(nonExistentUserId, secondQuizId, newName)).toStrictEqual({
                error: 'UNAUTHORISED', 
                message: expect.any(String)
            });
        });

        test('Name has invalid characters', () => {
            expect(adminQuizNameUpdate(newUserId, secondQuizId, invalidQuizName)).toStrictEqual({
                error: 'INVALID_QUIZ_NAME', 
                message: expect.any(String)
            });
            expect(adminQuizNameUpdate(newUserId, secondQuizId, invalidQuizName2)).toStrictEqual({
                error: 'INVALID_QUIZ_NAME', 
                message: expect.any(String)
            });
        });

        test('QuizId does not match an existing quiz', () => {
            expect(adminQuizNameUpdate(newUserId, noneExistentQuizId, newName)).toStrictEqual({
                error: 'INVALID_QUIZ_ID', 
                message: expect.any(String)
            });
        });

        test('QuizId does not match the given userId', () => {
            expect(adminQuizNameUpdate(newUserId, secondQuizId, newName)).toStrictEqual({
                error: 'INVALID_QUIZ_ID', 
                message: expect.any(String)
            });
        });

        test('Returns an error because the new name already exists in the quizzes of the owner', () => {
            expect(adminQuizNameUpdate(secondUserID, secondQuizId, quizName2)).toStrictEqual({
                error: 'DUPLICATE_QUIZ_NAME',
                message: expect.any(String)
            });
        });

        test('Name too short', () => {
            expect(adminQuizNameUpdate(secondUserID, secondQuizId, tooShortName)).toStrictEqual({
                error: 'INVALID_QUIZ_NAME',
                message: expect.any(String)
            });
        });

        test('Name too long', () => {
            expect(adminQuizNameUpdate(secondUserID, secondQuizId, overlyLongName)).toStrictEqual({
                error: 'INVALID_QUIZ_NAME',
                message: expect.any(String)
            });
        })

    });
})