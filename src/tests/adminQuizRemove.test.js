import { adminQuizRemove, adminQuizList } from "../quiz.js"
import { adminAuthRegister } from "../auth.js"
import { clear } from "../other.js"

const validEmail = 'funky.email@gmail.com';
const anotherValidEmail = 'cool.email@gmail.com';
const validPassword = '123';
const validUserName = 'Yuva';
const validUserLastName = 'N';

const quizName = 'Yuva quiz';
const anotherQuizName = 'A very nice quiz';
const quizName2 = 'Yuva quiz2';
const validDescription = 'a very nice description';
const nonExistentUserId = 1231231324;
const nonExistentQuizId = 1234431342;

describe('Tests for adminQuizRemove', () => {
    let newUserId, newUserQuiz, newUserQuiz2, secondUserId, secondUserQuiz;
    beforeEach(() => {
        clear();
        newUserId = adminAuthRegister(
            validEmail, 
            validPassword, 
            validUserName, 
            validUserLastName
        ).userId;
        
        newUserQuiz = adminQuizCreate(
            newUserId, 
            quizName,
            validDescription
        ).quizId;

        newUserQuiz2 = adminQuizCreate(
            newUserId, 
            anotherQuizName,
            validDescription
        ).quizId;

        secondUserId = adminAuthRegister(
            anotherValidEmail, 
            validPassword, 
            validUserName, 
            validUserLastName
        ).userId;
        secondUserQuiz = adminQuizCreate(
            secondUserId, 
            quizName2,
            validDescription
        ).quizId;
    }); 
    
    describe('Success cases', () => {
        test('check that adminQuizRemove returns empty object', () => {
            expect(adminQuizRemove(secondUserId, secondUserQuiz)).toStrictEqual({});
        });
        test('Remove the only quiz so QuizList shows an empty list', () => {
            adminQuizRemove(secondUserId, secondUserQuiz);
            expect(adminQuizList(secondUserId)).toStrictEqual({
                quizzes: []
            });
        });
        test('Remove first quiz so Quizlist shows 1 quiz left', () => {
            adminQuizRemove(newUserId, newUserQuiz);
            expect(adminQuizList(newUserId)).toStrictEqual({
                quizzes: [{
                    quizId: newUserQuiz2,
                    name: anotherQuizName
                }]
            });
        });
        test('Remove last quiz so Quizlist shows 1 quiz left', () => {
            adminQuizRemove(newUserId, newUserQuiz2);
            expect(adminQuizList(newUserId)).toStrictEqual({
                quizzes: [{
                    quizId: newUserQuiz,
                    name: quizName
                }]
            });
        }); 
        test('Remove multiple quizzes so there is none left', () => {
            adminQuizRemove(newUserId, newUserQuiz2);
            adminQuizRemove(newUserId, newUserQuiz);
            expect(adminQuizList(newUserId,)).toStrictEqual({
                quizzes: []
            });
        }); 
    });

    describe('Fail cases', () => {
        test('UserId does not exist', () => {
            expect(adminQuizRemove(nonExistentUserId, secondUserQuiz)).toStrictEqual({
                error: 'UNAUTHORISED', 
                message: expect.any(String)
            });
        });

        test('QuizId does not match an existing quiz', () => {
            expect(adminQuizRemove(newUserId, nonExistentQuizId)).toStrictEqual({
                error: 'INVALID_QUIZ_ID', 
                message: expect.any(String)
            });
        });

        test('QuizId does not match the given userId', () => {
            expect(adminQuizRemove(newUserId, secondUserQuiz)).toStrictEqual({
                error: 'INVALID_QUIZ_ID', 
                message: expect.any(String)
            });
        });
    });
});