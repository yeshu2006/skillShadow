import { body } from 'express-validator';

export const registerValidator = [
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters.'),
  body('email').trim().isEmail().normalizeEmail().withMessage('A valid email address is required.'),
  body('password')
    .isString()
    .isLength({ min: 8, max: 128 })
    .withMessage('Password must be at least 8 characters long.')
    .matches(/[A-Za-z]/)
    .withMessage('Password must contain at least one letter.')
    .matches(/\d/)
    .withMessage('Password must contain at least one number.'),
  body('role').isIn(['candidate', 'recruiter']).withMessage('Role must be candidate or recruiter.'),
  body('companyName')
    .if(body('role').equals('recruiter'))
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Company name is required for recruiter registration.'),
];

export const loginValidator = [
  body('email').trim().isEmail().normalizeEmail().withMessage('Valid email is required.'),
  body('password').isString().notEmpty().withMessage('Password is required.'),
];
