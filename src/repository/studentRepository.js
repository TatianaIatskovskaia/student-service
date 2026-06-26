import Student from "../model/student.js";

const students = new Map();

export const createStudent = ({id, name, password}) => {
    if (students.has(id)) {
        return false;
    }
    students.set(id, new Student(id, name, password));
    return true;
}

export const findStudentById = (id) => students.get(id);

export const deleteStudent = (id) => {
    const student = students.get(id);
    students.delete(id);
    return student;
};

export const updateStudent = (student) => {
    if (students.has(student.id)) {
        students.set(student.id, student);
        return student;
    }
};

export const findStudentsByName = (name) => [...students.values()].filter(student => student.name.toLowerCase() === name.toLowerCase());

export const countStudentsByNames = (names) => {
    names = names.map(n => n.toLowerCase());
    return [...students.values()].filter(student => names.includes(student.name.toLowerCase())).length;
};

export const findStudentsByMinScore = (exam, minScore) => [...students.values()].filter(student => student.scores[exam] >= minScore);