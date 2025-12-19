const express = require('express');
const router = express.Router();
const studentController = require('../controllers/student_controller');
const { authenticate, authorize } = require('../middlewares/auth_middleware');
// Create a new student
router.post('/createStudent', authenticate, authorize(['admin']), studentController.createStudent);

// Get all students
router.get('/AllStudents', authenticate, authorize(['admin', 'teacher']), studentController.getAllStudents);

// Search for students
router.get('/SearchStudents', authenticate, authorize(['admin', 'teacher']), studentController.searchStudents);

// Get a student by ID
router.get('/oneStudent/:id', authenticate, authorize(['admin', 'teacher']), studentController.getStudentById);

// Update a student by ID
router.put('/updateStudent/:id', authenticate, authorize(['admin']), studentController.updateStudent);

// Delete a student by ID
router.delete('/deleteStudent/:id', authenticate, authorize(['admin']), studentController.deleteStudent);

// Delete all students
router.delete('/deleteAllStudents', authenticate, authorize(['admin']), studentController.deleteAllStudents);

module.exports = (app) => app.use('/v1/students', router);
