import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { CandidateProfile } from '../models/CandidateProfile.js';
import { RecruiterProfile } from '../models/RecruiterProfile.js';
import { signAuthToken } from '../utils/jwt.js';
import { logActivity } from '../utils/activityLogger.js';
import { computeProfileCompletion } from '../services/skill/competencyFramework.js';

function setAuthCookie(res, token) {
  res.cookie('skillshadow_token', token, {
    httpOnly: true,
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export async function register(req, res) {
  const { name, email, password, role, companyName, companyWebsite, companySize, industry, roleTitle } =
    req.body;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    name,
    email: email.toLowerCase(),
    passwordHash,
    role,
    lastLoginAt: new Date(),
  });

  let profile = null;
  if (role === 'candidate') {
    profile = await CandidateProfile.create({
      userId: user._id,
      fullName: name,
      targetRole: 'Junior MERN Stack Developer',
      profileCompletion: computeProfileCompletion({ fullName: name, targetRole: 'Junior MERN Stack Developer' }),
    });
  } else {
    profile = await RecruiterProfile.create({
      userId: user._id,
      recruiterName: name,
      professionalEmail: email.toLowerCase(),
      companyName: companyName || 'Company Name',
      companyWebsite: companyWebsite || '',
      companySize: companySize || '11-50',
      industry: industry || 'Software & Technology',
      roleTitle: roleTitle || 'Technical Recruiter',
    });
  }

  const token = signAuthToken(user);
  setAuthCookie(res, token);

  await logActivity({
    userId: user._id,
    role: user.role,
    action: 'user_registered',
    entityType: 'User',
    entityId: user._id,
    summary: `Registered ${role} account (${user.email})`,
  });

  res.status(201).json({
    token,
    user: user.toSafeJSON(),
    profile,
  });
}

export async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');

  if (!user || !user.isActive) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const match = await bcrypt.compare(password, user.passwordHash);
  if (!match) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  user.lastLoginAt = new Date();
  await user.save();

  const profile =
    user.role === 'candidate'
      ? await CandidateProfile.findOne({ userId: user._id }).lean()
      : await RecruiterProfile.findOne({ userId: user._id }).lean();

  const token = signAuthToken(user);
  setAuthCookie(res, token);

  await logActivity({
    userId: user._id,
    role: user.role,
    action: 'user_login',
    entityType: 'User',
    entityId: user._id,
    summary: 'Signed in to SkillShadow',
  });

  res.json({
    token,
    user: user.toSafeJSON(),
    profile,
  });
}

export async function logout(_req, res) {
  res.clearCookie('skillshadow_token');
  res.json({ ok: true, message: 'Logged out successfully.' });
}

export async function getMe(req, res) {
  const profile =
    req.user.role === 'candidate'
      ? await CandidateProfile.findOne({ userId: req.user._id }).lean()
      : await RecruiterProfile.findOne({ userId: req.user._id }).lean();

  res.json({
    user: req.user.toSafeJSON(),
    profile,
  });
}
