import crypto from 'node:crypto';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

process.env.NODE_ENV = 'test';
process.env.ACCESS_TOKEN_SECRET = crypto.randomBytes(48).toString('hex');
process.env.TICKET_SIGNING_SECRET = crypto.randomBytes(48).toString('hex');
process.env.BCRYPT_SALT_ROUNDS = '4';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.COOKIE_SECURE = 'false';
process.env.COOKIE_SAME_SITE = 'lax';

const { default: app } = await import('../app.js');
const { User } = await import('../models/User.js');
const { Session } = await import('../models/Session.js');
const { Event } = await import('../models/Event.js');
const { Registration } = await import('../models/Registration.js');
const { Opportunity } = await import('../models/Opportunity.js');
const { SavedOpportunity } = await import('../models/SavedOpportunity.js');
const { Notification } = await import('../models/Notification.js');
const { Announcement } = await import('../models/Announcement.js');
const { AuditLog } = await import('../models/AuditLog.js');
const { processDueEventReminders } = await import('../services/reminderWorker.js');

const ORIGIN = 'http://localhost:5173';
const futureIso = (hoursFromNow) =>
  new Date(Date.now() + hoursFromNow * 60 * 60 * 1000).toISOString();

const registerAndLogin = async (email, role = 'student', fullName = 'Platform User') => {
  await request(app)
    .post('/api/auth/register')
    .set('Origin', ORIGIN)
    .send({
      fullName,
      email,
      password: 'StrongPassword!1',
      confirmPassword: 'StrongPassword!1',
      college: 'CampusConnect Institute',
      course: 'B.Tech CSE',
      yearOfStudy: '3rd Year',
    });

  if (role !== 'student') {
    await User.updateOne({ email }, { $set: { role } });
  }

  const loginRes = await request(app)
    .post('/api/auth/login')
    .set('Origin', ORIGIN)
    .send({ email, password: 'StrongPassword!1' });

  return {
    token: loginRes.body.accessToken,
    user: loginRes.body.user,
    cookie: loginRes.headers['set-cookie'],
  };
};

const flushListeners = () => new Promise((resolve) => setTimeout(resolve, 60));

const buildOpportunityPayload = (overrides = {}) => ({
  title: 'Cloud Engineering Summer Internship',
  shortDescription: 'Build resilient distributed APIs with mentor guidance.',
  description:
    'Join our cloud platform team for a 10-week paid engineering internship covering Node.js services, MongoDB scaling, and automated QA pipelines.',
  category: 'Internship',
  organization: 'Nimbus Labs',
  opportunityType: 'Summer',
  location: 'Remote',
  mode: 'Online',
  applicationUrl: 'https://careers.nimbuslabs.example/apply/summer-2027',
  applicationDeadline: futureIso(24 * 20),
  eligibility: 'Open to 2nd and 3rd year CS/IT students.',
  requiredSkills: ['Node.js', 'MongoDB', 'React'],
  compensation: '$1,500/month',
  publicationStatus: 'Published',
  ...overrides,
});

describe('CampusConnect Modules 6–8 Integration & Authorization API', () => {
  const dbName = `campusconnect_platform_test_${crypto.randomBytes(4).toString('hex')}`;

  beforeAll(async () => {
    const baseUri = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017';
    await mongoose.connect(`${baseUri}/${dbName}`, { serverSelectionTimeoutMS: 5000 });
    await Promise.all([
      User.init(),
      Session.init(),
      Event.init(),
      Registration.init(),
      Opportunity.init(),
      SavedOpportunity.init(),
      Notification.init(),
      Announcement.init(),
      AuditLog.init(),
    ]);
  });

  beforeEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      Session.deleteMany({}),
      Event.deleteMany({}),
      Registration.deleteMany({}),
      Opportunity.deleteMany({}),
      SavedOpportunity.deleteMany({}),
      Notification.deleteMany({}),
      Announcement.deleteMany({}),
      AuditLog.deleteMany({}),
    ]);
  });

  afterAll(async () => {
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.db.dropDatabase();
      await mongoose.disconnect();
    }
  });

  it('1. keeps organizer opportunities pending until admin approval and notifies recipients', async () => {
    const admin = await registerAndLogin('admin@campus.edu', 'admin', 'Admin One');
    const organizer = await registerAndLogin('org@campus.edu', 'organizer', 'Organizer One');
    const student = await registerAndLogin('stu@campus.edu', 'student', 'Student One');

    const submitRes = await request(app)
      .post('/api/opportunities')
      .set('Origin', ORIGIN)
      .set('Authorization', `Bearer ${organizer.token}`)
      .send(buildOpportunityPayload());

    expect(submitRes.status).toBe(201);
    expect(submitRes.body.opportunity.moderationStatus).toBe('Pending');
    const oppId = submitRes.body.opportunity.id;

    await flushListeners();

    // Hidden from public feed while pending
    const publicBefore = await request(app).get('/api/opportunities');
    expect(publicBefore.status).toBe(200);
    expect(publicBefore.body.opportunities).toHaveLength(0);

    // Admin received pending moderation notification
    const adminNotifs = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(adminNotifs.body.unreadCount).toBeGreaterThanOrEqual(1);

    // Admin approves & publishes
    const approveRes = await request(app)
      .patch(`/api/admin/opportunities/${oppId}/moderate`)
      .set('Origin', ORIGIN)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ moderationStatus: 'Approved', publicationStatus: 'Published', reason: 'Verified URL' });

    expect(approveRes.status).toBe(200);
    expect(approveRes.body.opportunity.moderationStatus).toBe('Approved');

    await flushListeners();

    // Visible publicly now without leaking moderation reason
    const publicAfter = await request(app).get('/api/opportunities');
    expect(publicAfter.body.opportunities).toHaveLength(1);
    expect(publicAfter.body.opportunities[0].moderationReason).toBeUndefined();

    // Student notified of new opportunity
    const studentNotifs = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${student.token}`);
    expect(studentNotifs.body.notifications.some((n) => n.type === 'New Opportunity')).toBe(true);
  });

  it('2. supports idempotent student bookmarking with strict cross-user isolation', async () => {
    const admin = await registerAndLogin('admin@campus.edu', 'admin', 'Admin');
    const stuA = await registerAndLogin('a@campus.edu', 'student', 'Student A');
    const stuB = await registerAndLogin('b@campus.edu', 'student', 'Student B');

    const created = await request(app)
      .post('/api/opportunities')
      .set('Origin', ORIGIN)
      .set('Authorization', `Bearer ${admin.token}`)
      .send(buildOpportunityPayload());
    const oppId = created.body.opportunity.id;

    // Duplicate saves are idempotent
    const save1 = await request(app)
      .post(`/api/opportunities/${oppId}/save`)
      .set('Origin', ORIGIN)
      .set('Authorization', `Bearer ${stuA.token}`);
    const save2 = await request(app)
      .post(`/api/opportunities/${oppId}/save`)
      .set('Origin', ORIGIN)
      .set('Authorization', `Bearer ${stuA.token}`);
    expect(save1.status).toBe(201);
    expect(save2.status).toBe(200);
    expect(save2.body.alreadySaved).toBe(true);

    // Cross-user isolation
    const listA = await request(app)
      .get('/api/opportunities/saved/me')
      .set('Authorization', `Bearer ${stuA.token}`);
    const listB = await request(app)
      .get('/api/opportunities/saved/me')
      .set('Authorization', `Bearer ${stuB.token}`);
    expect(listA.body.opportunities).toHaveLength(1);
    expect(listB.body.opportunities).toHaveLength(0);

    // Admin forbidden from student saved list
    const adminSaved = await request(app)
      .get('/api/opportunities/saved/me')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(adminSaved.status).toBe(403);

    // Unsave works cleanly
    const delRes = await request(app)
      .delete(`/api/opportunities/${oppId}/save`)
      .set('Origin', ORIGIN)
      .set('Authorization', `Bearer ${stuA.token}`);
    expect(delRes.status).toBe(200);

    const listAfter = await request(app)
      .get('/api/opportunities/saved/me')
      .set('Authorization', `Bearer ${stuA.token}`);
    expect(listAfter.body.opportunities).toHaveLength(0);
  });

  it('3. auto-closes expired opportunities from public discovery', async () => {
    const admin = await registerAndLogin('admin@campus.edu', 'admin', 'Admin');

    await request(app)
      .post('/api/opportunities')
      .set('Origin', ORIGIN)
      .set('Authorization', `Bearer ${admin.token}`)
      .send(
        buildOpportunityPayload({
          title: 'Expired Fellowship Listing',
          applicationDeadline: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
        }),
      );

    const res = await request(app).get('/api/opportunities');
    expect(res.status).toBe(200);
    expect(res.body.opportunities).toHaveLength(0);

    const dbDoc = await Opportunity.findOne({ title: 'Expired Fellowship Listing' }).lean();
    expect(dbDoc.publicationStatus).toBe('Closed');
  });

  it('4. sanitizes announcements, restricts audiences, notifies once, and logs audit entry', async () => {
    const admin = await registerAndLogin('admin@campus.edu', 'admin', 'Admin');
    const org = await registerAndLogin('org@campus.edu', 'organizer', 'Org');
    const stu = await registerAndLogin('stu@campus.edu', 'student', 'Stu');

    const draftRes = await request(app)
      .post('/api/announcements')
      .set('Origin', ORIGIN)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        title: 'Exam Schedule Update <script>alert(1)</script>',
        content: 'All campus labs close early this Friday.<script>evil()</script> Please plan accordingly.',
        audience: 'Students',
        priority: 'Important',
      });

    expect(draftRes.status).toBe(201);
    expect(draftRes.body.announcement.title).not.toContain('<script>');
    expect(draftRes.body.announcement.content).not.toContain('<script>');
    const annId = draftRes.body.announcement.id;

    // Draft hidden from public & zero notifications sent
    const beforePub = await request(app).get('/api/announcements');
    expect(beforePub.body.announcements).toHaveLength(0);
    expect(await Notification.countDocuments({})).toBe(0);

    // Non-admin cannot create or publish
    const stuCreate = await request(app)
      .post('/api/announcements')
      .set('Origin', ORIGIN)
      .set('Authorization', `Bearer ${stu.token}`)
      .send({ title: 'Fake Notice', content: 'Unauthorized announcement attempt.' });
    expect(stuCreate.status).toBe(403);

    // Publish twice -> only 1 notification per student
    await request(app)
      .patch(`/api/announcements/${annId}/publish`)
      .set('Origin', ORIGIN)
      .set('Authorization', `Bearer ${admin.token}`);
    await request(app)
      .patch(`/api/announcements/${annId}/publish`)
      .set('Origin', ORIGIN)
      .set('Authorization', `Bearer ${admin.token}`);
    await flushListeners();

    const stuList = await request(app)
      .get('/api/announcements')
      .set('Authorization', `Bearer ${stu.token}`);
    const orgList = await request(app)
      .get('/api/announcements')
      .set('Authorization', `Bearer ${org.token}`);
    expect(stuList.body.announcements).toHaveLength(1);
    expect(orgList.body.announcements).toHaveLength(0);

    const stuNotifs = await Notification.find({ recipient: stu.user.id, type: 'Announcement' });
    expect(stuNotifs).toHaveLength(1);

    const logs = await AuditLog.find({ action: 'announcement.published' });
    expect(logs.length).toBeGreaterThanOrEqual(1);
  });

  it('5. sends lifecycle notifications & idempotent reminders with cross-user notification guards', async () => {
    const org = await registerAndLogin('org@campus.edu', 'organizer', 'Organizer');
    const stuA = await registerAndLogin('stua@campus.edu', 'student', 'Student A');
    const stuB = await registerAndLogin('stub@campus.edu', 'student', 'Student B');

    const evRes = await request(app)
      .post('/api/events')
      .set('Origin', ORIGIN)
      .set('Authorization', `Bearer ${org.token}`)
      .send({
        title: 'API Security Bootcamp',
        shortDescription: 'Hands-on defense workshop.',
        description: 'Practical workshop covering JWT rotation, CSRF guards, and rate limiters.',
        category: 'Workshop',
        venue: 'Lab 204',
        eventMode: 'Offline',
        startDate: futureIso(0.5),
        endDate: futureIso(2.5),
        registrationDeadline: futureIso(0.25),
        capacity: 10,
      });
    const eventId = evRes.body.event.id;
    await request(app)
      .patch(`/api/events/${eventId}/publish`)
      .set('Origin', ORIGIN)
      .set('Authorization', `Bearer ${org.token}`);

    await request(app)
      .post(`/api/events/${eventId}/register`)
      .set('Origin', ORIGIN)
      .set('Authorization', `Bearer ${stuA.token}`);
    await flushListeners();

    // Organizer notification must NOT leak student email
    const orgNotifs = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${org.token}`);
    const serializedOrgNotifs = JSON.stringify(orgNotifs.body.notifications);
    expect(serializedOrgNotifs).not.toContain('stua@campus.edu');

    // Run reminder worker twice -> strictly 1 reminder per registration
    const firstTick = await processDueEventReminders(new Date());
    const secondTick = await processDueEventReminders(new Date());
    expect(firstTick.sent).toBe(1);
    expect(secondTick.sent).toBe(0);

    // Cross-user notification protection
    const stuANotifs = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${stuA.token}`);
    const targetNotifId = stuANotifs.body.notifications[0].id;

    const hackRead = await request(app)
      .patch(`/api/notifications/${targetNotifId}/read`)
      .set('Origin', ORIGIN)
      .set('Authorization', `Bearer ${stuB.token}`);
    expect(hackRead.status).toBe(404);

    // Owner marks read + marks all read + deletes
    const ownRead = await request(app)
      .patch(`/api/notifications/${targetNotifId}/read`)
      .set('Origin', ORIGIN)
      .set('Authorization', `Bearer ${stuA.token}`);
    expect(ownRead.status).toBe(200);
    expect(ownRead.body.notification.read).toBe(true);

    await request(app)
      .patch('/api/notifications/read-all')
      .set('Origin', ORIGIN)
      .set('Authorization', `Bearer ${stuA.token}`);
    const unreadRes = await request(app)
      .get('/api/notifications/unread-count')
      .set('Authorization', `Bearer ${stuA.token}`);
    expect(unreadRes.body.unreadCount).toBe(0);

    const delRes = await request(app)
      .delete(`/api/notifications/${targetNotifId}`)
      .set('Origin', ORIGIN)
      .set('Authorization', `Bearer ${stuA.token}`);
    expect(delRes.status).toBe(200);
  });

  it('6. enforces admin RBAC, user suspension/role safeguards, analytics aggregations, and safe CSV export', async () => {
    const admin = await registerAndLogin('admin@campus.edu', 'admin', 'Admin User');
    const student = await registerAndLogin('formula.student@campus.edu', 'student', '=CMD|Calc Student');

    // Student rejected from all admin routes
    const deniedOverview = await request(app)
      .get('/api/admin/dashboard/overview')
      .set('Authorization', `Bearer ${student.token}`);
    expect(deniedOverview.status).toBe(403);

    // Self-suspension forbidden
    const selfSuspend = await request(app)
      .patch(`/api/admin/users/${admin.user.id}/status`)
      .set('Origin', ORIGIN)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ accountStatus: 'suspended', reason: 'Testing self suspend' });
    expect(selfSuspend.status).toBe(400);

    // Promoting to admin via API rejected
    const adminPromote = await request(app)
      .patch(`/api/admin/users/${student.user.id}/role`)
      .set('Origin', ORIGIN)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ role: 'admin', reason: 'Should fail' });
    expect(adminPromote.status).toBe(400);

    // Assign organizer role & revoke sessions
    const roleRes = await request(app)
      .patch(`/api/admin/users/${student.user.id}/role`)
      .set('Origin', ORIGIN)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ role: 'organizer', reason: 'Approved club lead' });
    expect(roleRes.status).toBe(200);
    expect(roleRes.body.user.role).toBe('organizer');

    // Old session revoked -> refresh fails
    const refreshAfterRole = await request(app)
      .post('/api/auth/refresh')
      .set('Origin', ORIGIN)
      .set('Cookie', student.cookie);
    expect(refreshAfterRole.status).toBe(401);

    // Overview KPIs match actual DB counts
    const overviewRes = await request(app)
      .get('/api/admin/dashboard/overview')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(overviewRes.status).toBe(200);
    expect(overviewRes.body.kpis.totalUsers).toBe(2);
    expect(overviewRes.body.kpis.totalOrganizers).toBe(1);
    expect(overviewRes.body.kpis.totalAdmins).toBe(1);

    // All 5 analytics endpoints return structured series
    for (const seg of ['users', 'events', 'registrations', 'attendance', 'opportunities']) {
      const res = await request(app)
        .get(`/api/admin/analytics/${seg}?months=6`)
        .set('Authorization', `Bearer ${admin.token}`);
      expect(res.status).toBe(200);
      expect(res.body.analytics.months).toBe(6);
    }

    // CSV formula injection protection
    const csvRes = await request(app)
      .get('/api/admin/exports/users')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(csvRes.status).toBe(200);
    expect(csvRes.text).toContain("'=CMD|Calc Student");

    // Audit trail recorded role assignment
    const auditRes = await request(app)
      .get('/api/admin/audit-logs?targetType=User')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(auditRes.status).toBe(200);
    expect(auditRes.body.logs.some((log) => log.action === 'user.role_updated')).toBe(true);
  });
});
