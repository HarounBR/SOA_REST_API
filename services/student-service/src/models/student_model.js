const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    nom: {
        type: String,
        required: true
    },
    prenom: {
        type: String,
        required: true
    },
    promotion: {
        type: String,
        required: true
    },
    specialite: {
        type: String,
        required: true
    },
    contacts: {
        email: {
            type: String,
            required: true
        },
        phone: {
            type: String
        }
    }
}, { timestamps: true });

const Student = mongoose.model('Student', studentSchema);

module.exports = Student;
