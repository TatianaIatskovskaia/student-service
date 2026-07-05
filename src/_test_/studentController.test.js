import express from 'express';
import request from 'supertest';
import {beforeEach, describe, expect, it, jest} from '@jest/globals';

const mockService = {
    addStudent: jest.fn(),
    findStudent: jest.fn(),
    deleteStudent: jest.fn(),
    updateStudent: jest.fn(),
    addScore: jest.fn(),
    findStudentsByName: jest.fn(),
    countStudentsByNames: jest.fn(),
    findStudentsByMinScore: jest.fn()
};

jest.unstable_mockModule('../service/studentService.js', () => mockService);

const {default: studentRoutes} = await import('../routes/studentRoutes.js');

const app = express();
app.use(express.json());
app.use(studentRoutes);

beforeEach(() => {
    jest.clearAllMocks();
});

describe('Student Controller integration', () => {
    it('POST /student returns 204 for a valid payload', async () => {
        // Arrange
        const payload = {
            id: 1,
            name: 'John Doe',
            password: 'secret'
        };
        mockService.addStudent.mockResolvedValue(true);

        // Act
        const response = await request(app)
            .post('/student')
            .send(payload);

        // Assert
        expect(response.status).toBe(204);
        expect(response.text).toBe('');
        expect(mockService.addStudent).toHaveBeenCalledWith(payload);
    });

    it('POST /student returns 400 when validator rejects payload', async () => {
        // Arrange
        const payload = {
            id: 1,
            password: 'secret'
        };

        // Act
        const response = await request(app)
            .post('/student')
            .send(payload);

        // Assert
        expect(response.status).toBe(400);
        expect(response.body).toBe('"name" is required');
        expect(mockService.addStudent).not.toHaveBeenCalled();
    });

    it('POST /student returns 409 when service reports duplicate student', async () => {
        // Arrange
        mockService.addStudent.mockResolvedValue(false);

        // Act
        const response = await request(app)
            .post('/student')
            .send({
                id: 2,
                name: 'Jane Doe',
                password: 'secret'
            });

        // Assert
        expect(response.status).toBe(409);
    });

    it('GET /student/:id returns student data when student exists', async () => {
        // Arrange
        const student = {
            id: 3,
            name: 'Ann',
            password: 'hidden'
        };
        mockService.findStudent.mockResolvedValue(student);

        // Act
        const response = await request(app).get('/student/3');

        // Assert
        expect(response.status).toBe(200);
        expect(response.body).toEqual(student);
        expect(mockService.findStudent).toHaveBeenCalledWith('3');
    });

    it('GET /student/:id returns 404 when student does not exist', async () => {
        // Arrange
        mockService.findStudent.mockResolvedValue(null);

        // Act
        const response = await request(app).get('/student/7');

        // Assert
        expect(response.status).toBe(404);
        expect(response.body).toMatchObject({
            status: 404,
            error: 'Not Found',
            message: 'Student with id 7 not found',
            path: '/student/7'
        });
        expect(new Date(response.body.timestamp).toString()).not.toBe('Invalid Date');
    });

    it('DELETE /student/:id returns deleted student', async () => {
        // Arrange
        const deletedStudent = {
            id: 4,
            name: 'Eva'
        };
        mockService.deleteStudent.mockResolvedValue(deletedStudent);

        // Act
        const response = await request(app).delete('/student/4');

        // Assert
        expect(response.status).toBe(200);
        expect(response.body).toEqual(deletedStudent);
        expect(mockService.deleteStudent).toHaveBeenCalledWith('4');
    });

    it('PATCH /student/:id returns updated student for a valid payload', async () => {
        // Arrange
        const updatedStudent = {
            id: 5,
            name: 'Updated Name'
        };
        mockService.updateStudent.mockResolvedValue(updatedStudent);

        // Act
        const response = await request(app)
            .patch('/student/5')
            .send({name: 'Updated Name'});

        // Assert
        expect(response.status).toBe(200);
        expect(response.body).toEqual(updatedStudent);
        expect(mockService.updateStudent).toHaveBeenCalledWith('5', {name: 'Updated Name'});
    });

    it('PATCH /student/:id returns 400 when validator rejects payload', async () => {
        // Arrange
        const payload = {name: 123};

        // Act
        const response = await request(app)
            .patch('/student/5')
            .send(payload);

        // Assert
        expect(response.status).toBe(400);
        expect(response.body).toBe('"name" must be a string');
        expect(mockService.updateStudent).not.toHaveBeenCalled();
    });

    it('PATCH /student/:id returns 404 when student does not exist', async () => {
        // Arrange
        mockService.updateStudent.mockResolvedValue(null);

        // Act
        const response = await request(app)
            .patch('/student/9')
            .send({name: 'Ghost'});

        // Assert
        expect(response.status).toBe(404);
        expect(response.body).toMatchObject({
            status: 404,
            error: 'Not Found',
            message: 'Student with id 9 not found',
            path: '/student/9'
        });
    });

    it('PATCH /score/student/:id returns 204 for a valid score payload', async () => {
        // Arrange
        mockService.addScore.mockResolvedValue({id: 6});
        const payload = {
            examName: 'Math',
            score: 95
        };

        // Act
        const response = await request(app)
            .patch('/score/student/6')
            .send(payload);

        // Assert
        expect(response.status).toBe(204);
        expect(mockService.addScore).toHaveBeenCalledWith('6', 'Math', 95);
    });

    it('PATCH /score/student/:id returns 400 when validator rejects score', async () => {
        // Arrange
        const payload = {
            examName: 'Math',
            score: 101
        };

        // Act
        const response = await request(app)
            .patch('/score/student/6')
            .send(payload);

        // Assert
        expect(response.status).toBe(400);
        expect(response.body).toBe('"score" must be less than or equal to 100');
        expect(mockService.addScore).not.toHaveBeenCalled();
    });

    it('PATCH /score/student/:id returns 404 when student does not exist', async () => {
        // Arrange
        mockService.addScore.mockResolvedValue(null);

        // Act
        const response = await request(app)
            .patch('/score/student/11')
            .send({
                examName: 'Biology',
                score: 88
            });

        // Assert
        expect(response.status).toBe(404);
        expect(response.body).toMatchObject({
            status: 404,
            error: 'Not Found',
            message: 'Student with id 11 not found',
            path: '/score/student/11'
        });
    });

    it('GET /students/name/:name returns an empty array when service returns null', async () => {
        // Arrange
        mockService.findStudentsByName.mockResolvedValue(null);

        // Act
        const response = await request(app).get('/students/name/Alice');

        // Assert
        expect(response.status).toBe(200);
        expect(response.body).toEqual([]);
        expect(mockService.findStudentsByName).toHaveBeenCalledWith('Alice');
    });

    it('GET /quantity/students passes query names to service', async () => {
        // Arrange
        mockService.countStudentsByNames.mockResolvedValue(2);

        // Act
        const response = await request(app).get('/quantity/students?names=Ann&names=Bob');

        // Assert
        expect(response.status).toBe(200);
        expect(response.body).toBe(2);
        expect(mockService.countStudentsByNames).toHaveBeenCalledWith(['Ann', 'Bob']);
    });

    it('GET /students/exam/:exam/minscore/:minScore converts minScore to number', async () => {
        // Arrange
        const students = [{id: 12, scores: {Math: 90}}];
        mockService.findStudentsByMinScore.mockResolvedValue(students);

        // Act
        const response = await request(app).get('/students/exam/Math/minscore/80');

        // Assert
        expect(response.status).toBe(200);
        expect(response.body).toEqual(students);
        expect(mockService.findStudentsByMinScore).toHaveBeenCalledWith('Math', 80);
    });
});
