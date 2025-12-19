const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/database');
const config = require('./config');

const app = express();

app.set('trust proxy', 1); // Enable proxy trust for Docker/Gateway
app.use(helmet());
app.use(express.json());
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 200 }));




// routes
require('./routes/auth_routes')(app);

// error handler minimal
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: 'Internal Server Error app' });
});

connectDB().then(() => {
  app.listen(config.port, () => console.log(`Auth service listening on ${config.port}`));
});

module.exports = app; // for tests
