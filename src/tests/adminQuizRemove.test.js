import { adminQuizRemove, adminQuizList } from "../quiz.js"
import { adminAuthRegister } from "../auth.js"
import { clear } from "../other.js"

const valid_email = 'funky.email@gmail.com';
const kim_email = 'cool.email@gmail.com';
const valid_password = '123';
const valid_user_name = 'Yuva';
const valid_user_lastname = 'N';

const quiz_name = 'Yuva quiz';
const another_quiz_name = 'A very nice quiz';
const quiz2_name = 'Yuva quiz2';
const valid_description = 'a very nice description';
const non_existent_userId = 1231231324;
const non_existent_quizId = 1234431342;

describe('Tests for adminQuizRemove', () => {
    let new_user_ID, new_quiz_ID, second_quiz_ID, second_user_ID;
    beforeEach(() => {
        clear();
        new_user_ID = adminAuthRegister(
            valid_email, 
            valid_password, 
            valid_user_name, 
            valid_user_lastname
        ).userId;
        new_user_quiz = adminQuizCreate(
            new_user_ID, 
            quiz_name,
            valid_description
        ).quizId;
        new_user_quiz2 = adminQuizCreate(
            new_user_ID, 
            another_quiz_name,
            valid_description
        ).quizId;

        second_user_ID = adminAuthRegister(
            kim_email, 
            valid_password, 
            valid_user_name, 
            valid_user_lastname
        ).userId;
        second_user_quiz = adminQuizCreate(
            second_user_ID, 
            quiz2_name,
            valid_description
        ).quizId;
    }); 
    
    describe('Success cases', () => {
        test('check that adminQuizRemove returns empty object', () => {
            expect(adminQuizRemove(second_user_ID, second_user_quiz)).toStrictEqual({});
        });
        test('Remove the only quiz so QuizList shows an empty list', () => {
            adminQuizRemove(second_user_ID, second_user_quiz);
            expect(adminQuizList(second_user_ID)).toStrictEqual({
                quizzes: []
            });
        });
        test('Remove first quiz so Quizlist shows 1 quiz left', () => {
            adminQuizRemove(new_user_ID, new_user_quiz);
            expect(adminQuizList(new_user_ID)).toStrictEqual({
                quizzes: [{
                    quizId: new_user_quiz2,
                    name: another_quiz_name
                }]
            });
        });
        test('Remove last quiz so Quizlist shows 1 quiz left', () => {
            adminQuizRemove(new_user_ID, new_user_quiz2);
            expect(adminQuizList(new_user_ID)).toStrictEqual({
                quizzes: [{
                    quizId: new_user_quiz,
                    name: quiz_name
                }]
            });
        }); 
        test('Remove multiple quizzes so there is none left', () => {
            adminQuizRemove(new_user_ID, new_user_quiz2);
            adminQuizRemove(new_user_ID, new_user_quiz);
            expect(adminQuizList(new_user_ID,)).toStrictEqual({
                quizzes: []
            });
        }); 
    });

    describe('Fail cases', () => {
        test('UserId does not exist', () => {
            expect(adminQuizRemove(non_existent_userId, second_user_quiz)).toStrictEqual({
                error: 'UNAUTHORISED', 
                message: expect.any(String)
            });
        });

        test('QuizId does not match an existing quiz', () => {
            expect(adminQuizRemove(new_user_ID, non_existent_quizId)).toStrictEqual({
                error: 'INVALID_QUIZ_ID', 
                message: expect.any(String)
            });
        });

        test('QuizId does not match the given userId', () => {
            expect(adminQuizRemove(new_user_ID, second_user_quiz)).toStrictEqual({
                error: 'INVALID_QUIZ_ID', 
                message: expect.any(String)
            });
        });
    });
});