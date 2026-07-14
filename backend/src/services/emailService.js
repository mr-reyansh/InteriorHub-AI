const nodemailer = require('nodemailer');
const logger = require('../utils/logger');

const getTransporter = () => {
  if (!process.env.EMAIL_HOST) return null;
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    secure: process.env.EMAIL_PORT == 465,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
};

const sendEmail = async (to, subject, html) => {
  const transporter = getTransporter();
  if (!transporter) {
    logger.warn(`Email not configured. Would have sent: [${subject}] to ${to}`);
    return;
  }
  
  try {
    await transporter.sendMail({
      from: `"InteriorHub AI" <${process.env.EMAIL_FROM || process.env.EMAIL_USER}>`,
      to,
      subject,
      html,
    });
    logger.info(`Email sent to ${to}: ${subject}`);
  } catch (error) {
    logger.error(`Failed to send email to ${to}:`, error);
  }
};

const BRAND_COLOR = '#2563EB';
const APP_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

const baseTemplate = (content) => `
  <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; color: #333;">
    <h1 style="color: ${BRAND_COLOR};">InteriorHub AI</h1>
    <div style="background-color: #f8fafc; padding: 20px; border-radius: 8px;">
      ${content}
    </div>
    <p style="font-size: 12px; color: #64748b; margin-top: 20px; text-align: center;">
      © ${new Date().getFullYear()} InteriorHub AI. All rights reserved.
    </p>
  </div>
`;

exports.sendVerificationEmail = async (email, name, token) => {
  const url = `${APP_URL}/verify-email?token=${token}`;
  const content = `
    <h2>Welcome to InteriorHub AI, ${name}!</h2>
    <p>Please verify your email address to get started.</p>
    <a href="${url}" style="display: inline-block; background-color: ${BRAND_COLOR}; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Verify Email</a>
  `;
  await sendEmail(email, 'Verify your InteriorHub AI account', baseTemplate(content));
};

exports.sendPasswordResetEmail = async (email, name, token) => {
  const url = `${APP_URL}/reset-password?token=${token}`;
  const content = `
    <h2>Password Reset Request</h2>
    <p>Hi ${name}, we received a request to reset your password.</p>
    <a href="${url}" style="display: inline-block; background-color: ${BRAND_COLOR}; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Reset Password</a>
    <p>If you didn't request this, you can ignore this email.</p>
  `;
  await sendEmail(email, 'Reset your password - InteriorHub AI', baseTemplate(content));
};

exports.sendAppointmentConfirmation = async (email, name, details) => {
  const content = `
    <h2>Appointment Confirmed!</h2>
    <p>Hi ${name}, your consultation has been confirmed.</p>
    <ul>
      <li>Date: ${details.date}</li>
      <li>Time: ${details.time}</li>
      <li>Designer: ${details.designerName}</li>
    </ul>
    <p>You can access the meeting link from your dashboard.</p>
  `;
  await sendEmail(email, 'Consultation Confirmed', baseTemplate(content));
};

exports.sendAppointmentCancellation = async (email, name, details) => {
  const content = `
    <h2>Appointment Cancelled</h2>
    <p>Hi ${name}, your consultation on ${details.date} at ${details.time} has been cancelled.</p>
    <p>Reason: ${details.reason || 'Not provided'}</p>
  `;
  await sendEmail(email, 'Consultation Cancelled', baseTemplate(content));
};

exports.sendOrderConfirmation = async (email, name, details) => {
  const content = `
    <h2>Order Confirmed!</h2>
    <p>Hi ${name}, thank you for your order.</p>
    <p>Order Number: <strong>${details.orderNumber}</strong></p>
    <p>Total Amount: $${details.totalAmount}</p>
    <p>We'll notify you when your items ship.</p>
  `;
  await sendEmail(email, `Order ${details.orderNumber} Confirmed`, baseTemplate(content));
};

exports.sendWelcomeEmail = async (email, name) => {
  const content = `
    <h2>Your account is verified!</h2>
    <p>Welcome aboard, ${name}. You can now book consultations, upload room photos, and shop for premium furniture.</p>
    <a href="${APP_URL}/dashboard" style="display: inline-block; background-color: ${BRAND_COLOR}; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Go to Dashboard</a>
  `;
  await sendEmail(email, 'Welcome to InteriorHub AI!', baseTemplate(content));
};
