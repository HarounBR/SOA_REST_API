// src/services/token_service.js
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const config = require('../config');

function generateAccessToken(payload) {
  return jwt.sign(payload, config.jwt.accessSecret, { expiresIn: config.jwt.accessExpires });
}
function generateRefreshToken(payload) {
  return jwt.sign(payload, config.jwt.refreshSecret, { expiresIn: config.jwt.refreshExpires });
}
function verifyAccessToken(token) {
  return jwt.verify(token, config.jwt.accessSecret);
}
function verifyRefreshToken(token) {
  return jwt.verify(token, config.jwt.refreshSecret);
}
async function hashToken(token) {
  return bcrypt.hash(token, config.saltRounds);
}
async function compareToken(token, tokenHash) {
  return bcrypt.compare(token, tokenHash);
}
module.exports = { generateAccessToken, generateRefreshToken, verifyAccessToken, verifyRefreshToken, hashToken, compareToken };
