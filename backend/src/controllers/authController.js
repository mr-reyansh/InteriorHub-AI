const bcrypt = require('bcryptjs');
const { executeQuery } = require('../config/db');
const {
  generateAccessToken,
  generateRefreshToken,
  generateVerificationToken,
  verifyRefreshToken
} = require('../utils/jwt');
const { successResponse, errorResponse, generateSecureToken } = require('../utils/helpers');
const emailService = require('../services/emailService');
const logger = require('../utils/logger');
const { AppError } = require('../middleware/errorHandler');

exports.register = async (req, res) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password) {
    throw new AppError('Name, email, and password are required', 400);
  }

  const existing = await executeQuery('SELECT id FROM Users WHERE email = @email', { email });
  if (existing.recordset.length > 0) {
    throw new AppError('Email already in use', 409);
  }

  const hashedPassword = await bcrypt.hash(password, 12);
  const userRole = role === 'designer' ? 'designer' : 'user';
  const verificationToken = generateVerificationToken({ email });

  const result = await executeQuery(
    `INSERT INTO Users (name, email, password_hash, role, verification_token)
     OUTPUT INSERTED.id, INSERTED.name, INSERTED.email
     VALUES (@name, @email, @password_hash, @role, @verification_token)`,
    { name, email, password_hash: hashedPassword, role: userRole, verification_token: verificationToken }
  );

  const newUser = result.recordset[0];

  // If role is designer, insert into Designers table
  if (userRole === 'designer') {
    await executeQuery('INSERT INTO Designers (user_id) VALUES (@user_id)', { user_id: newUser.id });
  }

  try {
    await emailService.sendVerificationEmail(newUser.email, newUser.name, verificationToken);
  } catch (err) {
    logger.error('Failed to send verification email:', err);
  }

  return successResponse(res, { user: newUser }, 'Registration successful. Please check your email to verify your account.', 201);
};

exports.login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    throw new AppError('Email and password are required', 400);
  }

  const result = await executeQuery('SELECT * FROM Users WHERE email = @email', { email });
  if (result.recordset.length === 0) {
    throw new AppError('Invalid credentials', 401);
  }

  const user = result.recordset[0];
  if (!user.is_active) {
    throw new AppError('Account deactivated', 403);
  }

  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) {
    throw new AppError('Invalid credentials', 401);
  }

  const accessToken = generateAccessToken({ id: user.id, role: user.role, name: user.name });
  const refreshToken = generateRefreshToken({ id: user.id });

  await executeQuery(
    'UPDATE Users SET last_login = GETUTCDATE(), refresh_token = @refresh_token WHERE id = @id',
    { refresh_token: refreshToken, id: user.id }
  );

  const { password_hash, verification_token, reset_token, ...safeUser } = user;
  return successResponse(res, { user: safeUser, accessToken, refreshToken }, 'Login successful');
};

exports.verifyEmail = async (req, res) => {
  const { token } = req.query;
  if (!token) throw new AppError('Token is required', 400);

  const result = await executeQuery('SELECT id, email, name FROM Users WHERE verification_token = @token', { token });
  if (result.recordset.length === 0) {
    throw new AppError('Invalid or expired token', 400);
  }

  const user = result.recordset[0];
  await executeQuery('UPDATE Users SET is_verified = 1, verification_token = NULL WHERE id = @id', { id: user.id });

  try {
    await emailService.sendWelcomeEmail(user.email, user.name);
  } catch (err) {
    logger.error('Failed to send welcome email:', err);
  }

  return successResponse(res, null, 'Email verified successfully');
};

exports.forgotPassword = async (req, res) => {
  const { email } = req.body;
  const result = await executeQuery('SELECT id, name FROM Users WHERE email = @email', { email });
  
  if (result.recordset.length > 0) {
    const user = result.recordset[0];
    const resetToken = generateSecureToken(32);
    const expires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await executeQuery(
      'UPDATE Users SET reset_token = @reset_token, reset_token_expires = @expires WHERE id = @id',
      { reset_token: resetToken, expires, id: user.id }
    );

    try {
      await emailService.sendPasswordResetEmail(email, user.name, resetToken);
    } catch (err) {
      logger.error('Failed to send password reset email:', err);
    }
  }

  return successResponse(res, null, 'If that email address is in our database, we will send you an email to reset your password.');
};

exports.resetPassword = async (req, res) => {
  const { token, newPassword } = req.body;
  if (!token || !newPassword) throw new AppError('Token and new password are required', 400);

  const result = await executeQuery(
    'SELECT id FROM Users WHERE reset_token = @token AND reset_token_expires > GETUTCDATE()',
    { token }
  );

  if (result.recordset.length === 0) {
    throw new AppError('Invalid or expired reset token', 400);
  }

  const user = result.recordset[0];
  const hashedPassword = await bcrypt.hash(newPassword, 12);

  await executeQuery(
    'UPDATE Users SET password_hash = @password_hash, reset_token = NULL, reset_token_expires = NULL WHERE id = @id',
    { password_hash: hashedPassword, id: user.id }
  );

  return successResponse(res, null, 'Password reset successfully');
};

exports.refreshToken = async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) throw new AppError('Refresh token required', 400);

  try {
    const decoded = verifyRefreshToken(refreshToken);
    const result = await executeQuery('SELECT id, role, name, refresh_token FROM Users WHERE id = @id', { id: decoded.id });
    
    if (result.recordset.length === 0 || result.recordset[0].refresh_token !== refreshToken) {
      throw new AppError('Invalid refresh token', 401);
    }

    const user = result.recordset[0];
    const accessToken = generateAccessToken({ id: user.id, role: user.role, name: user.name });

    return successResponse(res, { accessToken }, 'Token refreshed');
  } catch (err) {
    throw new AppError('Invalid or expired refresh token', 401);
  }
};

exports.logout = async (req, res) => {
  if (req.user) {
    await executeQuery('UPDATE Users SET refresh_token = NULL WHERE id = @id', { id: req.user.id });
  }
  return successResponse(res, null, 'Logged out successfully');
};

exports.getMe = async (req, res) => {
  const { password_hash, verification_token, reset_token, refresh_token, ...safeUser } = req.user;
  return successResponse(res, { user: safeUser }, 'User retrieved');
};
