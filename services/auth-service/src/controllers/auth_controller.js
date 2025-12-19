// src/controllers/auth.controller.js
const User = require('../models/user_model');
const bcrypt = require('bcrypt');
const tokenService = require('../services/token_service');
const { validateRegister, validateLogin } = require("../utils/validator");

async function register(req, res) {
  try {
    const { email, password, roles } = req.body;
    const { isValid, errors } = validateRegister(req.body);
    if (!isValid) return res.status(400).json({ errors });

    const existing = await User.findOne({ email });
    if (existing) return res.status(409).json({ message: 'User exists' });

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ email, passwordHash, roles: (roles && roles.length && roles[0] !== '') ? roles : ['student'] });
    res.status(201).json({ id: user._id, email: user.email });
  } catch (error) {
    res.status(500).json({ message: 'Internal Server Error reg' });
  }
}

async function login(req, res) {
  try {
    const { email, password } = req.body;
    const { isValid, errors } = validateLogin(req.body);
    if (!isValid) return res.status(400).json({ errors });

    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ message: 'Invalid credentials' });

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ message: 'Invalid credentials' });

    const payload = { sub: user._id.toString(), roles: user.roles };
    const accessToken = tokenService.generateAccessToken(payload);
    const refreshToken = tokenService.generateRefreshToken(payload);

    // store hashed refresh token
    const tokenHash = await tokenService.hashToken(refreshToken);
    user.refreshTokens.push({ tokenHash });
    await user.save();

    res.json({ accessToken, refreshToken });
  } catch (error) {
    res.status(500).json({ message: 'Internal Server Error log' });
  }
}

async function refresh(req, res) {
    try {
        const { refreshToken } = req.body;
        if (!refreshToken) return res.status(400).json({ message: 'refreshToken required' });

        let payload;
        try {
            payload = tokenService.verifyRefreshToken(refreshToken);
        } catch (e) {
            return res.status(401).json({ message: 'Invalid refresh token' });
        }

        const user = await User.findById(payload.sub);
        if (!user) return res.status(401).json({ message: 'Invalid token' });

        const match = user.refreshTokens.find(rt => tokenService.compareToken(refreshToken, rt.tokenHash));
        if (!match) return res.status(401).json({ message: 'Refresh token not recognised' });

        user.refreshTokens = user.refreshTokens.filter(rt => rt !== match);

        const newPayload = { sub: user._id.toString(), roles: user.roles };
        const newAccessToken = tokenService.generateAccessToken(newPayload);
        const newRefreshToken = tokenService.generateRefreshToken(newPayload);
        const newHash = await tokenService.hashToken(newRefreshToken);
        user.refreshTokens.push({ tokenHash: newHash });
        await user.save();

        res.json({ accessToken: newAccessToken, refreshToken: newRefreshToken });
    } catch (error) {
        res.status(500).json({ message: 'Internal Server Error ref' });
    }
}

async function logout(req, res) {
    try {
        const { refreshToken } = req.body;
        if (!refreshToken) return res.status(400).json({ message: 'refreshToken required' });

        let payload;
        try {
            payload = tokenService.verifyRefreshToken(refreshToken);
        } catch (e) {
            return res.status(200).json({ message: 'Logged out' });
        }

        const user = await User.findById(payload.sub);
        if (user) {
            user.refreshTokens = user.refreshTokens.filter(rt => !tokenService.compareToken(refreshToken, rt.tokenHash));
            await user.save();
        }

        res.json({ message: 'Logged out' });
    } catch (error) {
        res.status(500).json({ message: 'Internal Server Error out' });
    }
}

async function me(req, res) {
  try {
    const userId = req.user && req.user.sub;
    if (!userId) return res.status(401).end();
    const user = await User.findById(userId).select('-passwordHash -refreshTokens');
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: 'Internal Server Error me' });
  }
}


module.exports = { register, login, refresh, logout, me };
