const jwt = require('jsonwebtoken');
const User = require('../models/User');

module.exports = async function (req, res, next) {
  try {
    const authHeader = req.header('Authorization');
    if (!authHeader) {
      return res.status(401).json({ message: 'No token provided' });
    }

    const token = authHeader.replace('Bearer ', '');
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }

    req.user = user; // attach to request
    next();
  } catch (err) {
    console.error('Auth Middleware Error:', err.message);
    res.status(401).json({ message: 'Invalid or expired token' });
  }
};


// const express = require('express');
// const bcrypt = require('bcrypt');
// const jwt = require('jsonwebtoken');
// const User = require('../models/User');
// const router = express.Router();

// router.post('/signup', async (req, res) => {
//   try {
//     const { name, email, password } = req.body;
//     const existing = await User.findOne({ email });
//     if (existing) return res.status(400).json({ message: 'Email exists' });
//     const salt = await bcrypt.genSalt(10);
//     const passwordHash = await bcrypt.hash(password, salt);
//     const user = new User({ name, email, passwordHash });
//     await user.save();
//     const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);
//     res.json({ token, user: { id: user._id, name: user.name, email: user.email }});
//   } catch (err) { res.status(500).json({ message: err.message }); }
// });

// router.post('/login', async (req, res) => {
//   try {
//     const { email, password } = req.body;
//     const user = await User.findOne({ email });
//     if (!user) return res.status(400).json({ message: 'Invalid creds' });
//     const ok = await bcrypt.compare(password, user.passwordHash);
//     if (!ok) return res.status(400).json({ message: 'Invalid creds' });
//     const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);
//     res.json({ token, user: { id: user._id, name: user.name, email: user.email }});
//   } catch (err) { res.status(500).json({ message: err.message }); }
// });

// module.exports = router;
