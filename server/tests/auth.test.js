import crypto from 'node:crypto';
import express from 'express';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

process.env.NODE_ENV = 'test';
process.env.ACCESS_TOKEN_SECRET = crypto.randomBytes(48).toString('hex');
process.env.BCRYPT_SALT_ROUNDS = '4';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.COOKIE_SECURE = 'false';
process.env.COOKIE_SAME_SITE = 'lax';

const emailServiceModule = await import('../services/emailService.js');
const sendEmailSpy = vi
  .spyOn(emailServiceModule, 'sendPasswordResetEmail')
  .mockResolvedValue({ delivered: true, mode: 'mock' });

const { default: app } = await import('../app.js');
const { User } = await import('../models/User.js');
const { Session } = await import('../models/Session.js');
const { PasswordResetToken } = await import('../models/PasswordResetToken.js');
const { authenticate } = await import('../middleware/authenticate.js');
const { authorize } = await import('../middleware/authorize.js');
const { hashOpaqueToken } = await import('../utils/tokenUtils.js');

const buildStudentPayload = (overrides = {}) => ({
  fullName: 'Aarav Sharma',
  email: 'aarav.sharma@campus.edu',
  password: 'StrongPassword!1',
  confirmPassword: 'StrongPassword!1',
  college: 'Campus Institute of Technology',
  course: 'B.Tech Computer Science',
  yearOfStudy: '2nd Year',
  ...overrides,
});

const extractRefreshCookie = (res) => {
  const cookies = res.headers['set-cookie'] || [];
  const raw = cookies.find((item) => item.startsWith('cc_refresh_token='));
  return raw ? raw.split(';')[0] : null;
};

describe('CampusConnect Authentication & Authorization API', () => {
  const isolatedDbName = `campusconnect_auth_test_${crypto.randomBytes(4).toString('hex')}`;
  const testMongoUri =
    process.env.TEST_MONGODB_URI || `mongodb://127.0.0.1:27017/${isolatedDbName}`;

  beforeAll(async () => {
    await mongoose.connect(testMongoUri, { serverSelectionTimeoutMS: 5000 });
    await Promise.all([
      User.syncIndexes(),
      Session.syncIndexes(),
      PasswordResetToken.syncIndexes(),
    ]);
  });

  afterAll(async () => {
    if (mongoose.connection.readyState === 1) {
      const dbName = mongoose.connection.db?.databaseName || '';
      if (dbName.includes('test')) {
        await mongoose.connection.dropDatabase();
      }
      await mongoose.disconnect();
    }
  });

  beforeEach(async () => {
    sendEmailSpy.mockClear();
    await Promise.all([
      User.deleteMany({}),
      Session.deleteMany({}),
      PasswordResetToken.deleteMany({}),
    ]);
  });

  it('1. registers a student account and sets an HTTP-only refresh cookie', async () => {
    const payload = buildStudentPayload();
    const res = await request(app)
      .post('/api/auth/register')
      .set('Origin', 'http://localhost:5173')
      .send(payload);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.accessToken).toBeTruthy();
    expect(res.body.user.role).toBe('student');
    expect(res.body.user.accountStatus).toBe('active');
    expect(res.body.user.email).toBe('aarav.sharma@campus.edu');
    expect(res.body.user.passwordHash).toBeUndefined();

    const rawCookies = res.headers['set-cookie'] || [];
    const refreshCookie = rawCookies.find((c) => c.startsWith('cc_refresh_token='));
    expect(refreshCookie).toBeDefined();
    expect(refreshCookie).toContain('HttpOnly');
  });

  it('2. rejects duplicate email registration with 409', async () => {
    await request(app).post('/api/auth/register').send(buildStudentPayload());
    const dup = await request(app)
      .post('/api/auth/register')
      .send(buildStudentPayload({ email: 'AARAV.SHARMA@CAMPUS.EDU' }));

    expect(dup.status).toBe(409);
    expect(dup.body.success).toBe(false);
  });

  it('3. rejects invalid registration data (weak, mismatched, >72-byte password, bad email)', async () => {
    const weakRes = await request(app)
      .post('/api/auth/register')
      .send(buildStudentPayload({ password: 'weak', confirmPassword: 'weak' }));
    expect(weakRes.status).toBe(400);

    const longPwd = `A1!${'a'.repeat(75)}`;
    const longRes = await request(app)
      .post('/api/auth/register')
      .send(buildStudentPayload({ password: longPwd, confirmPassword: longPwd }));
    expect(longRes.status).toBe(400);

    const mismatchRes = await request(app)
      .post('/api/auth/register')
      .send(buildStudentPayload({ confirmPassword: 'OtherPassword!2' }));
    expect(mismatchRes.status).toBe(400);

    const badEmailRes = await request(app)
      .post('/api/auth/register')
      .send(buildStudentPayload({ email: 'not-an-email' }));
    expect(badEmailRes.status).toBe(400);
  });

  it('4. hashes passwords with bcrypt before persistence and compares securely', async () => {
    const payload = buildStudentPayload();
    await request(app).post('/api/auth/register').send(payload);

    const storedUser = await User.findOne({ email: payload.email }).select('+passwordHash');
    expect(storedUser.passwordHash).toMatch(/^\$2[aby]\$/);
    expect(storedUser.passwordHash).not.toBe(payload.password);
    expect(await storedUser.comparePassword(payload.password)).toBe(true);
    expect(await storedUser.comparePassword('WrongPassword!1')).toBe(false);
  });

  it('5. logs in a valid user and issues access token + HTTP-only refresh cookie', async () => {
    const payload = buildStudentPayload();
    await request(app).post('/api/auth/register').send(payload);

    const successRes = await request(app)
      .post('/api/auth/login')
      .send({ email: payload.email, password: payload.password });

    expect(successRes.status).toBe(200);
    expect(successRes.body.accessToken).toBeTruthy();
    expect(successRes.body.user.passwordHash).toBeUndefined();
    expect(extractRefreshCookie(successRes)).toBeTruthy();
  });

  it('6. rejects incorrect password and unknown email with identical generic message', async () => {
    const payload = buildStudentPayload();
    await request(app).post('/api/auth/register').send(payload);

    const wrongPwdRes = await request(app)
      .post('/api/auth/login')
      .send({ email: payload.email, password: 'WrongPassword!9' });
    const unknownRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'missing@campus.edu', password: 'WrongPassword!9' });

    expect(wrongPwdRes.status).toBe(401);
    expect(unknownRes.status).toBe(401);
    expect(wrongPwdRes.body.message).toBe(unknownRes.body.message);
  });

  it('7. rejects suspended accounts on login and protected requests', async () => {
    const payload = buildStudentPayload();
    const regRes = await request(app).post('/api/auth/register').send(payload);
    const { accessToken } = regRes.body;

    await User.updateOne({ email: payload.email }, { $set: { accountStatus: 'suspended' } });

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: payload.email, password: payload.password });
    expect(loginRes.status).toBe(403);

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(meRes.status).toBe(403);
  });

  it('8. rotates refresh tokens and stores only the updated hash in MongoDB', async () => {
    const regRes = await request(app).post('/api/auth/register').send(buildStudentPayload());
    const initialCookie = extractRefreshCookie(regRes);
    const initialRaw = initialCookie.split('=')[1];
    const [sessionId, initialSecret] = initialRaw.split('.');

    const refreshRes = await request(app)
      .post('/api/auth/refresh')
      .set('Origin', 'http://localhost:5173')
      .set('Cookie', [initialCookie]);

    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.accessToken).toBeTruthy();

    const rotatedCookie = extractRefreshCookie(refreshRes);
    expect(rotatedCookie).toBeTruthy();
    expect(rotatedCookie).not.toBe(initialCookie);

    const rotatedSecret = rotatedCookie.split('=')[1].split('.')[1];
    const session = await Session.findById(sessionId).select('+refreshTokenHash');
    expect(session.refreshTokenHash).toBe(hashOpaqueToken(rotatedSecret));
    expect(session.refreshTokenHash).not.toBe(hashOpaqueToken(initialSecret));
  });

  it('9. detects refresh token reuse and revokes the active session', async () => {
    const regRes = await request(app).post('/api/auth/register').send(buildStudentPayload());
    const initialCookie = extractRefreshCookie(regRes);

    const refreshRes = await request(app)
      .post('/api/auth/refresh')
      .set('Origin', 'http://localhost:5173')
      .set('Cookie', [initialCookie]);
    const rotatedCookie = extractRefreshCookie(refreshRes);

    const reuseRes = await request(app)
      .post('/api/auth/refresh')
      .set('Origin', 'http://localhost:5173')
      .set('Cookie', [initialCookie]);
    expect(reuseRes.status).toBe(401);

    const afterReuseRes = await request(app)
      .post('/api/auth/refresh')
      .set('Origin', 'http://localhost:5173')
      .set('Cookie', [rotatedCookie]);
    expect(afterReuseRes.status).toBe(401);
  });

  it('10. logs out the current session and revokes both access and refresh tokens', async () => {
    const regRes = await request(app).post('/api/auth/register').send(buildStudentPayload());
    const { accessToken } = regRes.body;
    const cookie = extractRefreshCookie(regRes);

    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('Origin', 'http://localhost:5173')
      .set('Cookie', [cookie]);
    expect(logoutRes.status).toBe(200);

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(meRes.status).toBe(401);

    const refreshRes = await request(app)
      .post('/api/auth/refresh')
      .set('Origin', 'http://localhost:5173')
      .set('Cookie', [cookie]);
    expect(refreshRes.status).toBe(401);
  });

  it('11. logs out all active sessions for a user', async () => {
    const payload = buildStudentPayload();
    const sessionOne = await request(app).post('/api/auth/register').send(payload);
    const sessionTwo = await request(app)
      .post('/api/auth/login')
      .send({ email: payload.email, password: payload.password });

    const logoutAllRes = await request(app)
      .post('/api/auth/logout-all')
      .set('Authorization', `Bearer ${sessionOne.body.accessToken}`)
      .set('Origin', 'http://localhost:5173');
    expect(logoutAllRes.status).toBe(200);

    const meOne = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${sessionOne.body.accessToken}`);
    const meTwo = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${sessionTwo.body.accessToken}`);
    expect(meOne.status).toBe(401);
    expect(meTwo.status).toBe(401);
  });

  it('12. returns safe current user data from GET /api/auth/me', async () => {
    expect((await request(app).get('/api/auth/me')).status).toBe(401);
    expect(
      (await request(app).get('/api/auth/me').set('Authorization', 'Bearer not-a-jwt')).status,
    ).toBe(401);

    const regRes = await request(app).post('/api/auth/register').send(buildStudentPayload());
    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${regRes.body.accessToken}`);

    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe('aarav.sharma@campus.edu');
    expect(meRes.body.user.passwordHash).toBeUndefined();
  });

  it('13. handles forgot-password generically and stores only a hashed reset token', async () => {
    const payload = buildStudentPayload();
    await request(app).post('/api/auth/register').send(payload);

    const existingRes = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: payload.email });
    const missingRes = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'nobody@campus.edu' });

    expect(existingRes.status).toBe(200);
    expect(missingRes.status).toBe(200);
    expect(existingRes.body.message).toBe(missingRes.body.message);
    expect(sendEmailSpy).toHaveBeenCalledTimes(1);

    const rawToken = sendEmailSpy.mock.calls[0][0].resetUrl.split('/reset-password/')[1];
    const storedRecord = await PasswordResetToken.findOne().select('+tokenHash');
    expect(storedRecord.tokenHash).toBe(hashOpaqueToken(rawToken));
    expect(storedRecord.tokenHash).not.toBe(rawToken);
  });

  it('14. resets password, revokes active sessions, and blocks token reuse', async () => {
    const payload = buildStudentPayload();
    const regRes = await request(app).post('/api/auth/register').send(payload);
    const oldAccessToken = regRes.body.accessToken;

    await request(app).post('/api/auth/forgot-password').send({ email: payload.email });
    const rawToken = sendEmailSpy.mock.calls[0][0].resetUrl.split('/reset-password/')[1];

    const newPassword = 'NewStrongPassword!2';
    const resetRes = await request(app)
      .post(`/api/auth/reset-password/${rawToken}`)
      .send({ password: newPassword, confirmPassword: newPassword });
    expect(resetRes.status).toBe(200);

    const oldMeRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${oldAccessToken}`);
    expect(oldMeRes.status).toBe(401);

    const oldLoginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: payload.email, password: payload.password });
    expect(oldLoginRes.status).toBe(401);

    const newLoginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: payload.email, password: newPassword });
    expect(newLoginRes.status).toBe(200);

    const reuseRes = await request(app)
      .post(`/api/auth/reset-password/${rawToken}`)
      .send({ password: 'AnotherPassword!3', confirmPassword: 'AnotherPassword!3' });
    expect(reuseRes.status).toBe(400);
  });

  it('15. rejects expired password reset tokens', async () => {
    const payload = buildStudentPayload();
    await request(app).post('/api/auth/register').send(payload);
    await request(app).post('/api/auth/forgot-password').send({ email: payload.email });

    const rawToken = sendEmailSpy.mock.calls[0][0].resetUrl.split('/reset-password/')[1];
    await PasswordResetToken.updateOne(
      { tokenHash: hashOpaqueToken(rawToken) },
      { $set: { expiresAt: new Date(Date.now() - 60_000) } },
    );

    const res = await request(app)
      .post(`/api/auth/reset-password/${rawToken}`)
      .send({ password: 'NewStrongPassword!2', confirmPassword: 'NewStrongPassword!2' });
    expect(res.status).toBe(400);
  });

  it('16. rejects public admin registration attempts', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send(buildStudentPayload({ role: 'admin' }));

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/role/i);
    expect(await User.countDocuments()).toBe(0);
  });

  it('17. enforces role-based authorization across student, organizer, and admin roles', async () => {
    const rbacApp = express();
    rbacApp.get('/admin-only', authenticate, authorize('admin'), (_req, res) =>
      res.json({ ok: true }),
    );
    rbacApp.get('/staff-only', authenticate, authorize('organizer', 'admin'), (_req, res) =>
      res.json({ ok: true }),
    );
    rbacApp.get(
      '/all-roles',
      authenticate,
      authorize('student', 'organizer', 'admin'),
      (_req, res) => res.json({ ok: true }),
    );

    const studentToken = (
      await request(app).post('/api/auth/register').send(buildStudentPayload())
    ).body.accessToken;

    await request(app)
      .post('/api/auth/register')
      .send(buildStudentPayload({ email: 'org@campus.edu' }));
    await User.updateOne({ email: 'org@campus.edu' }, { $set: { role: 'organizer' } });
    const orgToken = (
      await request(app)
        .post('/api/auth/login')
        .send({ email: 'org@campus.edu', password: 'StrongPassword!1' })
    ).body.accessToken;

    await request(app)
      .post('/api/auth/register')
      .send(buildStudentPayload({ email: 'admin@campus.edu' }));
    await User.updateOne({ email: 'admin@campus.edu' }, { $set: { role: 'admin' } });
    const adminToken = (
      await request(app)
        .post('/api/auth/login')
        .send({ email: 'admin@campus.edu', password: 'StrongPassword!1' })
    ).body.accessToken;

    expect((await request(rbacApp).get('/admin-only')).status).toBe(401);
    expect(
      (await request(rbacApp).get('/admin-only').set('Authorization', `Bearer ${studentToken}`))
        .status,
    ).toBe(403);
    expect(
      (await request(rbacApp).get('/admin-only').set('Authorization', `Bearer ${orgToken}`)).status,
    ).toBe(403);
    expect(
      (await request(rbacApp).get('/admin-only').set('Authorization', `Bearer ${adminToken}`))
        .status,
    ).toBe(200);

    expect(
      (await request(rbacApp).get('/staff-only').set('Authorization', `Bearer ${studentToken}`))
        .status,
    ).toBe(403);
    expect(
      (await request(rbacApp).get('/staff-only').set('Authorization', `Bearer ${orgToken}`)).status,
    ).toBe(200);
    expect(
      (await request(rbacApp).get('/all-roles').set('Authorization', `Bearer ${studentToken}`))
        .status,
    ).toBe(200);
  });

  it('18. rejects browser state-changing requests with untrusted Origin header (CSRF defense)', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Origin', 'https://evil.example.com')
      .send({ email: 'student@campus.edu', password: 'StrongPassword!1' });

    expect(res.status).toBe(403);
    expect(res.body.message).toMatch(/origin/i);
  });
});
