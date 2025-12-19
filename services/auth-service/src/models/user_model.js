// src/models/user.model.js
const mongoose = require('mongoose');

const RefreshTokenSchema = new mongoose.Schema({
  tokenHash: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

const UserSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, index: true },
  passwordHash: { type: String, required: true },
  roles: { type: [String], default: ['student'] },
  createdAt: { type: Date, default: Date.now },
  refreshTokens: { type: [RefreshTokenSchema], default: [] }
});

module.exports = mongoose.model('User', UserSchema);
