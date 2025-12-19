const jwt = require('jsonwebtoken');

const JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET;

function authenticate(req, res, next) {
    const auth = req.headers.authorization;
    if (!auth || !auth.startsWith('Bearer ')) return res.status(401).json({ message: 'Missing token' });
    const token = auth.split(' ')[1];
    try {
        const payload = jwt.verify(token, JWT_ACCESS_SECRET);
        req.user = payload;
        return next();
    } catch (e) {
        return res.status(401).json({ message: 'Invalid token' });
    }
}

function authorize(allowedRoles = []) {
    return (req, res, next) => {
        if (!req.user) return res.status(401).json({ message: 'Not authenticated' });
        const roles = req.user.roles || [];
        const ok = allowedRoles.length === 0 || roles.some(r => allowedRoles.includes(r));
        if (!ok) return res.status(403).json({ message: 'Forbidden' });
        next();
    };
}

module.exports = { authenticate, authorize };
