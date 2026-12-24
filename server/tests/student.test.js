import crypto from 'node:crypto';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

process.env.NODE_ENV = 'test';
process.env.ACCESS_TOKEN_SECRET = crypto.randomBytes(48).toString('hex');
process.env.BCRYPT_SALT_ROUNDS = '4';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.COOKIE_SECURE = 'false';
process.env.COOKIE_SAME_SITE = 'lax';

const profileImageService = await import('../services/profileImageService.js');
const uploadAvatarSpy = vi.spyOn(profileImageService, 'uploadProfileAvatar');
const deleteAvatarSpy = vi.spyOn(profileImageService, 'deleteProfileAvatar');

const { default: app } = await import('../app.js');
const { User } = await import('../models/User.js');
const { Session } = await import('../models/Session.js');
const { calculateProfileCompletion } = await import('../utils/profileCompletion.js');
const { ApiError } = await import('../utils/ApiError.js');

// Minimal valid 1x1 binary image headers for magic-byte validation tests.
const VALID_PNG_BUFFER = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
]);
const VALID_JPEG_BUFFER = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
const VALID_WEBP_BUFFER = Buffer.from('RIFF\x24\x00\x00\x00WEBPVP8 \x18\x00\x00\x00', 'binary');

const buildStudentPayload = (overrides = {}) => ({
  fullName: 'Aarav Sharma',
  email: 'aarav.sharma@campus.edu',
  password: 'StrongPassword!1',
  confirmPassword: 'StrongPassword!1',
  college: 'National Institute of Technology',
  course: 'B.Tech Computer Science',
  yearOfStudy: '3rd Year',
  ...overrides,
});

const registerAndGetAuth = async (overrides = {}) => {
  const payload = buildStudentPayload(overrides);
  const res = await request(app)
    .post('/api/auth/register')
    .set('Origin', 'http://localhost:5173')
    .send(payload);
  return {
    token: res.body.accessToken,
    user: res.body.user,
    payload,
  };
};

describe('CampusConnect Student Profile & Dashboard API', () => {
  const isolatedDbName = `campusconnect_student_test_${crypto.randomBytes(4).toString('hex')}`;
  const testMongoUri =
    process.env.TEST_MONGODB_URI || `mongodb://127.0.0.1:27017/${isolatedDbName}`;

  beforeAll(async () => {
    await mongoose.connect(testMongoUri, { serverSelectionTimeoutMS: 5000 });
    await Promise.all([User.syncIndexes(), Session.syncIndexes()]);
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
    uploadAvatarSpy.mockReset();
    deleteAvatarSpy.mockReset();
    uploadAvatarSpy.mockResolvedValue({
      url: 'https://res.cloudinary.com/demo/image/upload/v1/campusconnect/avatars/student_1.webp',
      publicId: 'campusconnect/avatars/student_1',
    });
    deleteAvatarSpy.mockResolvedValue({ deleted: true });
    await Promise.all([User.deleteMany({}), Session.deleteMany({})]);
  });

  it('1. fetches the authenticated student profile with dynamic completion and no secrets', async () => {
    const { token, user } = await registerAndGetAuth();

    const res = await request(app)
      .get('/api/students/me/profile')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.profile.id).toBe(user.id);
    expect(res.body.profile.email).toBe('aarav.sharma@campus.edu');
    expect(res.body.profile.passwordHash).toBeUndefined();
    expect(res.body.profile.profileImagePublicId).toBeUndefined();
    expect(res.body.profileCompletion.completionPercentage).toBe(35);
    expect(res.body.profileCompletion.missingFields.length).toBeGreaterThan(0);
  });

  it('2. updates full name and updates profileUpdatedAt', async () => {
    const { token } = await registerAndGetAuth();

    const res = await request(app)
      .patch('/api/students/me/profile')
      .set('Origin', 'http://localhost:5173')
      .set('Authorization', `Bearer ${token}`)
      .send({ fullName: 'Aarav Kumar Sharma' });

    expect(res.status).toBe(200);
    expect(res.body.profile.fullName).toBe('Aarav Kumar Sharma');
    expect(res.body.profile.profileUpdatedAt).toBeTruthy();
  });

  it('3. updates college information', async () => {
    const { token } = await registerAndGetAuth();

    const res = await request(app)
      .patch('/api/students/me/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ college: 'Indian Institute of Science' });

    expect(res.status).toBe(200);
    expect(res.body.profile.college).toBe('Indian Institute of Science');
  });

  it('4. updates course and academic year', async () => {
    const { token } = await registerAndGetAuth();

    const res = await request(app)
      .patch('/api/students/me/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ course: 'M.Tech AI Systems', yearOfStudy: 'Postgraduate' });

    expect(res.status).toBe(200);
    expect(res.body.profile.course).toBe('M.Tech AI Systems');
    expect(res.body.profile.yearOfStudy).toBe('Postgraduate');
  });

  it('5. updates bio and raises profile completion percentage', async () => {
    const { token } = await registerAndGetAuth();

    const res = await request(app)
      .patch('/api/students/me/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ bio: 'Full-stack MERN developer passionate about campus developer communities.' });

    expect(res.status).toBe(200);
    expect(res.body.profile.bio).toContain('MERN developer');
    expect(res.body.profileCompletion.completionPercentage).toBe(50);
  });

  it('6. adds skills cleanly', async () => {
    const { token } = await registerAndGetAuth();

    const res = await request(app)
      .patch('/api/students/me/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ skills: ['React', 'Node.js', 'MongoDB'] });

    expect(res.status).toBe(200);
    expect(res.body.profile.skills).toEqual(['React', 'Node.js', 'MongoDB']);
  });

  it('7. removes skills via partial update', async () => {
    const { token } = await registerAndGetAuth();

    await request(app)
      .patch('/api/students/me/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ skills: ['React', 'Node.js', 'Docker'] });

    const res = await request(app)
      .patch('/api/students/me/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ skills: ['React', 'Docker'] });

    expect(res.status).toBe(200);
    expect(res.body.profile.skills).toEqual(['React', 'Docker']);
  });

  it('8. adds interests cleanly', async () => {
    const { token } = await registerAndGetAuth();

    const res = await request(app)
      .patch('/api/students/me/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ interests: ['Hackathons', 'Cloud Native'] });

    expect(res.status).toBe(200);
    expect(res.body.profile.interests).toEqual(['Hackathons', 'Cloud Native']);
  });

  it('9. normalizes and removes duplicate skills (case-insensitive)', async () => {
    const { token } = await registerAndGetAuth();

    const res = await request(app)
      .patch('/api/students/me/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ skills: ['React', ' react ', 'REACT', 'Node.js', 'node.js'] });

    expect(res.status).toBe(200);
    expect(res.body.profile.skills).toEqual(['React', 'Node.js']);

    const tooMany = Array.from({ length: 16 }, (_, idx) => `Skill ${idx + 1}`);
    const limitRes = await request(app)
      .patch('/api/students/me/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ skills: tooMany });
    expect(limitRes.status).toBe(400);
  });

  it('10. normalizes and removes duplicate interests (case-insensitive)', async () => {
    const { token } = await registerAndGetAuth();

    const res = await request(app)
      .patch('/api/students/me/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ interests: ['AI/ML', 'ai/ml', '  Design  ', 'design'] });

    expect(res.status).toBe(200);
    expect(res.body.profile.interests).toEqual(['AI/ML', 'Design']);
  });

  it('11. rejects invalid or non-HTTPS social URLs and accepts valid HTTPS URLs', async () => {
    const { token } = await registerAndGetAuth();

    const httpRes = await request(app)
      .patch('/api/students/me/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ linkedinUrl: 'http://linkedin.com/in/aarav' });
    expect(httpRes.status).toBe(400);

    const jsRes = await request(app)
      .patch('/api/students/me/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ portfolioUrl: 'javascript:alert(1)' });
    expect(jsRes.status).toBe(400);

    const badRes = await request(app)
      .patch('/api/students/me/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ githubUrl: 'not-a-url' });
    expect(badRes.status).toBe(400);

    const okRes = await request(app)
      .patch('/api/students/me/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({
        linkedinUrl: 'https://linkedin.com/in/aarav',
        githubUrl: 'https://github.com/aarav',
        portfolioUrl: 'https://aarav.dev',
      });
    expect(okRes.status).toBe(200);
    expect(okRes.body.profile.githubUrl).toBe('https://github.com/aarav');
  });

  it('12. rejects bio exceeding 300 characters', async () => {
    const { token } = await registerAndGetAuth();

    const res = await request(app)
      .patch('/api/students/me/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ bio: 'a'.repeat(301) });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/300/i);
  });

  it('13. rejects unauthorized or protected profile field updates (mass assignment prevention)', async () => {
    const { token } = await registerAndGetAuth();

    const protectedAttempts = [
      { email: 'hacked@campus.edu' },
      { role: 'admin' },
      { accountStatus: 'suspended' },
      { passwordHash: 'injected-hash' },
      { profileImage: 'https://evil.example.com/pic.png' },
      { profileImagePublicId: 'evil-id' },
      { unexpectedField: 'value' },
    ];

    for (const attempt of protectedAttempts) {
      const res = await request(app)
        .patch('/api/students/me/profile')
        .set('Authorization', `Bearer ${token}`)
        .send(attempt);
      expect(res.status).toBe(400);
    }

    const stored = await User.findOne({ email: 'aarav.sharma@campus.edu' });
    expect(stored.role).toBe('student');
    expect(stored.accountStatus).toBe('active');
    expect(stored.profileImage).toBeNull();
  });

  it('14. prevents cross-user profile access and modification', async () => {
    const studentA = await registerAndGetAuth({ email: 'student.a@campus.edu', fullName: 'Student A' });
    const studentB = await registerAndGetAuth({ email: 'student.b@campus.edu', fullName: 'Student B' });

    const crossRoute = await request(app)
      .get(`/api/students/${studentB.user.id}/profile`)
      .set('Authorization', `Bearer ${studentA.token}`);
    expect(crossRoute.status).toBe(404);

    // Passing another user's id inside PATCH body is rejected.
    const hijackRes = await request(app)
      .patch('/api/students/me/profile')
      .set('Authorization', `Bearer ${studentA.token}`)
      .send({ id: studentB.user.id, fullName: 'Hijacked' });
    expect(hijackRes.status).toBe(400);

    const bProfile = await request(app)
      .get('/api/students/me/profile')
      .set('Authorization', `Bearer ${studentB.token}`);
    expect(bProfile.body.profile.fullName).toBe('Student B');
  });

  it('15. rejects organizer access to student-only profile and dashboard routes', async () => {
    const { payload } = await registerAndGetAuth({ email: 'org@campus.edu' });
    await User.updateOne({ email: 'org@campus.edu' }, { $set: { role: 'organizer' } });
    const orgToken = (
      await request(app)
        .post('/api/auth/login')
        .send({ email: payload.email, password: payload.password })
    ).body.accessToken;

    expect(
      (await request(app).get('/api/students/me/profile').set('Authorization', `Bearer ${orgToken}`))
        .status,
    ).toBe(403);
    expect(
      (await request(app).get('/api/students/me/dashboard').set('Authorization', `Bearer ${orgToken}`))
        .status,
    ).toBe(403);
  });

  it('16. rejects admin access to student-only routes', async () => {
    const { payload } = await registerAndGetAuth({ email: 'admin@campus.edu' });
    await User.updateOne({ email: 'admin@campus.edu' }, { $set: { role: 'admin' } });
    const adminToken = (
      await request(app)
        .post('/api/auth/login')
        .send({ email: payload.email, password: payload.password })
    ).body.accessToken;

    expect(
      (await request(app).get('/api/students/me/profile').set('Authorization', `Bearer ${adminToken}`))
        .status,
    ).toBe(403);
    expect(
      (await request(app).patch('/api/students/me/profile').set('Authorization', `Bearer ${adminToken}`).send({ bio: 'x' }))
        .status,
    ).toBe(403);
  });

  it('17. calculates dashboard overview and profile completion dynamically without fake metrics', async () => {
    const { token } = await registerAndGetAuth();

    await request(app)
      .patch('/api/students/me/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({
        bio: 'Building full-stack projects.',
        skills: ['React', 'Express'],
        interests: ['Open Source'],
        linkedinUrl: 'https://linkedin.com/in/aarav',
        githubUrl: 'https://github.com/aarav',
      });

    const dashRes = await request(app)
      .get('/api/students/me/dashboard')
      .set('Authorization', `Bearer ${token}`);

    expect(dashRes.status).toBe(200);
    expect(dashRes.body.overview.completionPercentage).toBe(90);
    expect(dashRes.body.overview.totalSkills).toBe(2);
    expect(dashRes.body.overview.totalInterests).toBe(1);
    expect(dashRes.body.overview.accountStatus).toBe('active');
    expect(dashRes.body.overview.eventsCount).toBeUndefined();
    expect(dashRes.body.profileCompletion.missingFields.map((f) => f.key)).toEqual(['profileImage']);

    const fullCalc = calculateProfileCompletion({
      ...dashRes.body.student,
      profileImage: 'https://res.cloudinary.com/demo/image/upload/v1/avatar.webp',
    });
    expect(fullCalc.completionPercentage).toBe(100);
  });

  it('18. validates avatar uploads (type, magic bytes, size) and replaces old Cloudinary assets', async () => {
    const { token } = await registerAndGetAuth();

    // Missing file
    const missingRes = await request(app)
      .post('/api/students/me/avatar')
      .set('Authorization', `Bearer ${token}`);
    expect(missingRes.status).toBe(400);

    // Unsupported MIME type
    const svgRes = await request(app)
      .post('/api/students/me/avatar')
      .set('Authorization', `Bearer ${token}`)
      .attach('avatar', Buffer.from('<svg></svg>'), {
        filename: 'evil.svg',
        contentType: 'image/svg+xml',
      });
    expect(svgRes.status).toBe(400);

    // Spoofed PNG magic bytes
    const spoofRes = await request(app)
      .post('/api/students/me/avatar')
      .set('Authorization', `Bearer ${token}`)
      .attach('avatar', Buffer.from('not really a png file'), {
        filename: 'fake.png',
        contentType: 'image/png',
      });
    expect(spoofRes.status).toBe(400);

    // Oversized file (> 5 MB)
    const oversized = Buffer.alloc(5 * 1024 * 1024 + 10);
    VALID_PNG_BUFFER.copy(oversized);
    const largeRes = await request(app)
      .post('/api/students/me/avatar')
      .set('Authorization', `Bearer ${token}`)
      .attach('avatar', oversized, {
        filename: 'big.png',
        contentType: 'image/png',
      });
    expect(largeRes.status).toBe(413);

    // Valid PNG upload
    const firstUpload = await request(app)
      .post('/api/students/me/avatar')
      .set('Authorization', `Bearer ${token}`)
      .attach('avatar', VALID_PNG_BUFFER, {
        filename: 'avatar.png',
        contentType: 'image/png',
      });
    expect(firstUpload.status).toBe(200);
    expect(firstUpload.body.profile.profileImage).toContain('cloudinary.com');
    expect(firstUpload.body.profile.profileImagePublicId).toBeUndefined();
    expect(uploadAvatarSpy).toHaveBeenCalledTimes(1);

    // Valid JPEG upload replaces old avatar and removes old asset
    uploadAvatarSpy.mockResolvedValueOnce({
      url: 'https://res.cloudinary.com/demo/image/upload/v2/campusconnect/avatars/student_2.webp',
      publicId: 'campusconnect/avatars/student_2',
    });
    const secondUpload = await request(app)
      .post('/api/students/me/avatar')
      .set('Authorization', `Bearer ${token}`)
      .attach('avatar', VALID_JPEG_BUFFER, {
        filename: 'avatar.jpg',
        contentType: 'image/jpeg',
      });
    expect(secondUpload.status).toBe(200);
    expect(deleteAvatarSpy).toHaveBeenCalledWith('campusconnect/avatars/student_1');

    // Valid WebP upload also accepted
    uploadAvatarSpy.mockResolvedValueOnce({
      url: 'https://res.cloudinary.com/demo/image/upload/v3/campusconnect/avatars/student_3.webp',
      publicId: 'campusconnect/avatars/student_3',
    });
    const webpUpload = await request(app)
      .post('/api/students/me/avatar')
      .set('Authorization', `Bearer ${token}`)
      .attach('avatar', VALID_WEBP_BUFFER, {
        filename: 'avatar.webp',
        contentType: 'image/webp',
      });
    expect(webpUpload.status).toBe(200);

    // Unconfigured Cloudinary error surfaces honestly as 503
    uploadAvatarSpy.mockRejectedValueOnce(
      new ApiError(503, 'Profile image storage (Cloudinary) is not configured.'),
    );
    const unconfiguredRes = await request(app)
      .post('/api/students/me/avatar')
      .set('Authorization', `Bearer ${token}`)
      .attach('avatar', VALID_PNG_BUFFER, {
        filename: 'avatar.png',
        contentType: 'image/png',
      });
    expect(unconfiguredRes.status).toBe(503);
  });

  it('19. deletes the current student avatar and restores default state safely', async () => {
    const { token } = await registerAndGetAuth();

    await request(app)
      .post('/api/students/me/avatar')
      .set('Authorization', `Bearer ${token}`)
      .attach('avatar', VALID_PNG_BUFFER, {
        filename: 'avatar.png',
        contentType: 'image/png',
      });

    const delRes = await request(app)
      .delete('/api/students/me/avatar')
      .set('Authorization', `Bearer ${token}`);

    expect(delRes.status).toBe(200);
    expect(delRes.body.profile.profileImage).toBeNull();
    expect(deleteAvatarSpy).toHaveBeenCalledWith('campusconnect/avatars/student_1');
    expect(delRes.body.profileCompletion.missingFields.map((f) => f.key)).toContain('profileImage');

    // Deleting again when no avatar exists still succeeds cleanly.
    const secondDel = await request(app)
      .delete('/api/students/me/avatar')
      .set('Authorization', `Bearer ${token}`);
    expect(secondDel.status).toBe(200);
  });

  it('20. handles database errors cleanly through centralized error middleware', async () => {
    const { token } = await registerAndGetAuth();
    const originalFindById = User.findById.bind(User);
    let callCount = 0;

    const spy = vi.spyOn(User, 'findById').mockImplementation((...args) => {
      callCount += 1;
      // Call 1 comes from authenticate middleware; call 2 comes from studentService.getStudentProfile.
      if (callCount === 2) {
        return Promise.reject(new Error('Simulated database failure'));
      }
      return originalFindById(...args);
    });

    try {
      const res = await request(app)
        .get('/api/students/me/profile')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(500);
      expect(res.body.success).toBe(false);
    } finally {
      spy.mockRestore();
    }
  });
});
