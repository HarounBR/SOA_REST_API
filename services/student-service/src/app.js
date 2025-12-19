require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const bodyParser = require('body-parser');
const connectDB = require('./config/database');

const app = express();
app.set('trust proxy', 1);
const PORT = process.env.PORT || 3000;

// Connect to the database
connectDB();

// Middleware
app.use(helmet());
app.use(bodyParser.json());
app.use(rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 requests per 15 minutes
    message: 'Too many requests from this IP, please try again after 15 minutes'
}));

// Routes
require('./routes/student_routes')(app);

// Basic error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).send('Something broke!');
});

// Start the server
app.listen(PORT, () => {
    console.log(`Student Service running on port ${PORT}`);
});

module.exports = app;
