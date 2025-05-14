<<<<<<< HEAD
import User from '../models/User.js'; // uppercase 'U'
=======
import User from '../models/User.js';
>>>>>>> ec69ad846480aca49f733a68b9755b78e0959c4b
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

// REGISTER
export const register = async (req, res) => {
  const { name, email, password, role, branchUUID } = req.body;

  try {
    const hashedPassword=  await bcrypt.hash(password, 10);

    const user = new User({ 
      name, 
      email, 
      password: hashedPassword, 
      role, 
      branchUUID: role === 'restaurant' ? branchUUID : null 
    });

    await user.save();
    res.status(201).json({ message: 'User Registered' });

  } catch (err) {
    res.status(400).json({ error: 'Registration Failed', details: err.message });
  }
};

// LOGIN
export const login = async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: 'Invalid Credentials' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: 'Invalid Credentials' });

    const token = jwt.sign(
      { id: user._id, role: user.role, branchUUID: user.branchUUID || null },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    res.json({ token });

  } catch (err) {
    res.status(500).json({ message: 'Login Failed', error: err.message });
  }
};
