const Student = require('../models/student_model');

const axios = require('axios');

// Create a new student
exports.createStudent = async (req, res) => {
    try {
        const { contacts, password } = req.body;

        // 1. Validations
        if (!contacts || !contacts.email) {
            return res.status(400).json({ message: 'Email is required' });
        }
        if (!password) {
            return res.status(400).json({ message: 'Password is required to create an account' });
        }

        const existingStudent = await Student.findOne({ 'contacts.email': contacts.email });
        if (existingStudent) {
            return res.status(409).send({ message: 'Student with this email already exists' });
        }

        // 2. Register User in Auth Service
        // We use the docker service name "auth-service" and port 4000
        let authResponse;
        try {
            authResponse = await axios.post('http://auth-service:4000/v1/auth/register', {
                email: contacts.email,
                password: password,
                roles: ['student']
            });
        } catch (authError) {
            // If auth service fails (e.g. user already exists or server error), return that error
            if (authError.response) {
                return res.status(authError.response.status).json(authError.response.data);
            }
            return res.status(500).json({ message: 'Failed to communicate with Auth Service' });
        }

        const userId = authResponse.data.id; // Assuming auth-service returns { id: ... }

        // 3. Create Student Profile linked to userId
        const studentData = {
            ...req.body,
            userId: userId
        };
        // Remove password from studentData so we don't save it in student DB
        delete studentData.password;

        const student = new Student(studentData);
        await student.save();

        res.status(201).send(student);
    } catch (error) {
        console.error(error);
        res.status(500).send(error); //Changed from 400 to 500 to catch general errors better
    }
};

// Get all students with pagination
exports.getAllStudents = async (req, res) => {
    try {
        const { limit = 10, skip = 0 } = req.query;
        const students = await Student.find({})
            .limit(parseInt(limit))
            .skip(parseInt(skip));
        res.status(200).send(students);
    } catch (error) {
        res.status(500).send(error);
    }
};

// Get a student by ID
exports.getStudentById = async (req, res) => {
    try {
        const student = await Student.findById(req.params.id);
        if (!student) {
            return res.status(404).send();
        }
        res.status(200).send(student);
    } catch (error) {
        res.status(500).send(error);
    }
};

// Update a student by ID
exports.updateStudent = async (req, res) => {
    try {
        const student = await Student.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
        if (!student) {
            return res.status(404).send();
        }
        res.status(200).send(student);
    } catch (error) {
        res.status(400).send(error);
    }
};

// Delete all students
exports.deleteAllStudents = async (req, res) => {
    try {
        await Student.deleteMany({});
        res.status(200).send({ message: 'All students deleted successfully' });
    } catch (error) {
        res.status(500).send(error);
    }
};

// Delete a student by ID
exports.deleteStudent = async (req, res) => {
    try {
        const student = await Student.findByIdAndDelete(req.params.id);
        if (!student) {
            return res.status(404).send();
        }
        res.status(200).send({ message: 'Student deleted successfully' });
    } catch (error) {
        res.status(500).send(error);
    }
};

// Search for students by nom or promotion
exports.searchStudents = async (req, res) => {
    try {
        const { nom, promotion } = req.query;
        const query = {};
        if (nom) {
            query.nom = { $regex: nom, $options: 'i' }; // Case-insensitive search
        }
        if (promotion) {
            query.promotion = promotion;
        }
        const students = await Student.find(query);
        res.status(200).send(students);
    } catch (error) {
        res.status(500).send(error);
    }
};