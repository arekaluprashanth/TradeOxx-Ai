import { Router } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { PrismaClient } from '@prisma/client';
import { Resend } from 'resend';

const router = Router();
const prisma = new PrismaClient();
const resend = new Resend(process.env.RESEND_API_KEY);
const JWT_SECRET = process.env.JWT_SECRET || 'tradeoxx_super_secret_key_2026';

// Helper to send email via Resend
async function sendEmail(to, otp) {
  const mailFrom = process.env.MAIL_FROM || 'onboarding@resend.dev';
  await resend.emails.send({
    from: mailFrom,
    to: [to],
    subject: 'Verify your TradeOxx AI account',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: #0A1024; color: #ffffff; border-radius: 12px;">
        <h2 style="color: #3b82f6;">Welcome to TradeOxx AI</h2>
        <p>Your verification code is:</p>
        <h1 style="font-size: 36px; letter-spacing: 5px; color: #06b6d4;">${otp}</h1>
        <p>This code is valid for 15 minutes. Please enter it in the application to complete your action.</p>
      </div>
    `,
  });
}

// POST /api/auth/check-email
router.post('/check-email', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Email is required' });
    const user = await prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } });
    return res.json({ registered: !!user });
  } catch (err) {
    console.error('Check email error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/auth/send-verification-code
router.post('/send-verification-code', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Email is required' });
    const cleanEmail = email.trim().toLowerCase();

    const user = await prisma.user.findUnique({ where: { email: cleanEmail } });
    if (!user) return res.status(400).json({ error: 'Email is not registered.' });
    if (user.isVerified) return res.status(400).json({ error: 'User is already verified.' });

    const otp = crypto.randomInt(100000, 999999).toString();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
    const hashedOtp = await bcrypt.hash(otp, 10);

    await prisma.token.deleteMany({ where: { userId: user.id, type: 'VERIFY_EMAIL' } });
    await prisma.token.create({
      data: { userId: user.id, token: hashedOtp, type: 'VERIFY_EMAIL', expiresAt },
    });

    await sendEmail(cleanEmail, otp);
    return res.json({ sent: true, message: 'Verification code sent.' });
  } catch (err) {
    console.error('Send verification code error:', err);
    return res.status(500).json({ error: 'Failed to send verification code' });
  }
});

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { email, username, password, code } = req.body;
    if (!email || !username || !password || !code) {
      return res.status(400).json({ error: 'All fields are required' });
    }
    const cleanEmail = email.trim().toLowerCase();

    const existing = await prisma.user.findUnique({ where: { email: cleanEmail } });
    if (existing) return res.status(409).json({ error: 'Email already registered', registered: true });

    // Verify OTP code
    // For registration without pre-creation, code verification happens after user creation or temporary storage.
    // Here we create user with isVerified: false, then verify code.
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const user = await prisma.user.create({
      data: {
        email: cleanEmail,
        username: username.trim(),
        passwordHash,
        isVerified: false,
        profile: { create: { displayName: username.trim() } },
      },
    });

    const otp = crypto.randomInt(100000, 999999).toString();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
    const hashedOtp = await bcrypt.hash(otp, 10);

    await prisma.token.create({
      data: { userId: user.id, token: hashedOtp, type: 'VERIFY_EMAIL', expiresAt },
    });

    await sendEmail(cleanEmail, otp);

    return res.status(201).json({
      registered: true,
      message: 'Account created. Please check your email for the verification code.',
    });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/auth/verify
router.post('/verify', async (req, res) => {
  try {
    const { email, code } = req.body;
    if (!email || !code) return res.status(400).json({ error: 'Email and code required' });

    const user = await prisma.user.findUnique({ where: { email: email.trim().toLowerCase() }, include: { profile: true } });
    if (!user) return res.status(400).json({ error: 'User not found' });

    const dbToken = await prisma.token.findFirst({
      where: { userId: user.id, type: 'VERIFY_EMAIL' },
      orderBy: { createdAt: 'desc' },
    });

    if (!dbToken || new Date() > dbToken.expiresAt) {
      return res.status(400).json({ error: 'Invalid or expired verification code' });
    }

    const isMatch = await bcrypt.compare(code, dbToken.token);
    if (!isMatch) return res.status(400).json({ error: 'Invalid verification code' });

    await prisma.user.update({ where: { id: user.id }, data: { isVerified: true } });
    await prisma.token.delete({ where: { id: dbToken.id } });

    const token = jwt.sign({ sub: user.id, email: user.email }, JWT_SECRET, { expiresIn: '1d' });
    return res.json({ access_token: token, user: { id: user.id, email: user.email, profile: user.profile } });
  } catch (err) {
    console.error('Verify error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { identifier, password } = req.body;
    if (!identifier || !password) return res.status(400).json({ error: 'Identifier and password required' });

    const cleanId = identifier.trim().toLowerCase();
    const user = await prisma.user.findFirst({
      where: {
        OR: [{ email: cleanId }, { username: cleanId }],
      },
      include: { profile: true },
    });

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    if (!user.isVerified) {
      return res.status(401).json({ error: 'Please verify your email address before logging in.', unverified: true });
    }

    const token = jwt.sign({ sub: user.id, email: user.email }, JWT_SECRET, { expiresIn: '1d' });
    return res.json({ access_token: token, user: { id: user.id, email: user.email, profile: user.profile } });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
