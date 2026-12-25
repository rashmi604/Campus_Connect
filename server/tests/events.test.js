import crypto from 'node:crypto';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

process.env.NODE_ENV = 'test';
process.env.ACCESS_TOKEN_SECRET = crypto.randomBytes(48).toString('hex');
process.env.TICKET_SIGNING_SECRET = crypto.randomBytes(48).toString('hex');
process.env.BCRYPT_SALT_ROUNDS = '4';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.COOKIE_SECURE = 'false';
process.env.COOKIE_SAME_SITE = 'lax';

const profileImageService = await import('../services/profileImageService.js');
const uploadBannerSpy = vi.spyOn(profileImageService, 'uploadEventBanner');
const deleteAssetSpy = vi.spyOn(profileImageService, 'deleteCloudinaryAsset');

const { default: app } = await import('../app.js');
const { User } = await import('../models/User.js');
const { Session } = await import('../models/Session.js');
const { Event } = await import('../models/Event.js');
const { Registration } = await import('../models/Registration.js');

const VALID_PNG_BUFFER = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
]);

const futureIso = (hoursFromNow) =>
  new Date(Date.now() + hoursFromNow * 60 * 60 * 1000).toISOString();

const buildEventPayload = (overrides = {}) => ({
  title: 'Autumn Campus Hackathon 2026',
  shortDescription: 'A 24-hour student build sprint focused on real campus problems.',
  description:
    'Join student developers, designers, and problem-solvers for a 24-hour hackathon featuring mentorship, demos, and project feedback.',
  category: 'Hackathon',
  venue: 'Innovation Hall, Block C',
  eventMode: 'Offline',
  startDate: futureIso(48),
  endDate: futureIso(72),
  registrationDeadline: futureIso(24),
  capacity: 50,
  eligibility: 'Open to all enrolled students',
  requirements: 'Bring your laptop and valid student ID card.',
  contactEmail: 'hackathon@campus.edu',
  tags: ['React', 'Node.js', 'Hackathon'],
  ...overrides,
});

const registerUser = async (email, role = 'student', fullName = 'Test User') => {
  const payload = {
    fullName,
    email,
    password: 'StrongPassword!1',
    confirmPassword: 'StrongPassword!1',
    college: 'Campus Institute of Technology',
    course: 'B.Tech Computer Science',
    yearOfStudy: '3rd Year',
  };
  await request(app).post('/api/auth/register').send(payload);
  if (role !== 'student') {
    await User.updateOne({ email }, { $set: { role } });
  }
  const loginRes = await request(app)
    .post('/api/auth/login')
    .send({ email, password: payload.password });
  return { token: loginRes.body.accessToken, user: loginRes.body.user };
};

const createPublishedEvent = async (orgToken, overrides = {}) => {
  const createRes = await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${orgToken}`)
    .send(buildEventPayload(overrides));
  expect(createRes.status).toBe(201);

  const pubRes = await request(app)
    .patch(`/api/events/${createRes.body.event.id}/publish`)
    .set('Authorization', `Bearer ${orgToken}`);
  expect(pubRes.status).toBe(200);
  return pubRes.body.event;
};

describe('CampusConnect Event Management, Registration & QR Attendance API', () => {
  const isolatedDbName = `campusconnect_events_test_${crypto.randomBytes(4).toString('hex')}`;
  const testMongoUri =
    process.env.TEST_MONGODB_URI || `mongodb://127.0.0.1:27017/${isolatedDbName}`;

  beforeAll(async () => {
    await mongoose.connect(testMongoUri, { serverSelectionTimeoutMS: 5000 });
    await Promise.all([
      User.syncIndexes(),
      Session.syncIndexes(),
      Event.syncIndexes(),
      Registration.syncIndexes(),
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
    uploadBannerSpy.mockReset();
    deleteAssetSpy.mockReset();
    uploadBannerSpy.mockResolvedValue({
      url: 'https://res.cloudinary.com/demo/image/upload/v1/campusconnect/event-banners/b1.webp',
      publicId: 'campusconnect/event-banners/b1',
    });
    deleteAssetSpy.mockResolvedValue({ deleted: true });
    await Promise.all([
      User.deleteMany({}),
      Session.deleteMany({}),
      Event.deleteMany({}),
      Registration.deleteMany({}),
    ]);
  });

  it('1. creates a draft event associated with the authenticated organizer and generates a unique slug', async () => {
    const org = await registerUser('org@campus.edu', 'organizer', 'Events Lead');
    const first = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${org.token}`)
      .send(buildEventPayload());
    const second = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${org.token}`)
      .send(buildEventPayload());

    expect(first.status).toBe(201);
    expect(first.body.event.status).toBe('Draft');
    expect(first.body.event.registeredCount).toBe(0);
    expect(first.body.event.organizer.id).toBe(org.user.id);
    expect(second.status).toBe(201);
    expect(second.body.event.slug).not.toBe(first.body.event.slug);
  });

  it('2. rejects invalid event data (bad dates, missing venue for offline, protected fields)', async () => {
    const org = await registerUser('org@campus.edu', 'organizer');

    const badEnd = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${org.token}`)
      .send(buildEventPayload({ startDate: futureIso(48), endDate: futureIso(24) }));
    expect(badEnd.status).toBe(400);

    const badDeadline = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${org.token}`)
      .send(buildEventPayload({ startDate: futureIso(24), endDate: futureIso(48), registrationDeadline: futureIso(30) }));
    expect(badDeadline.status).toBe(400);

    const missingVenue = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${org.token}`)
      .send(buildEventPayload({ venue: '' }));
    expect(missingVenue.status).toBe(400);

    const massAssign = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${org.token}`)
      .send(buildEventPayload({ registeredCount: 5, status: 'Published' }));
    expect(massAssign.status).toBe(400);
  });

  it('3. saves drafts hidden from public discovery and lists them under organizer my-events', async () => {
    const org = await registerUser('org@campus.edu', 'organizer');
    const created = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${org.token}`)
      .send(buildEventPayload({ title: 'Secret Draft Summit' }));

    const publicList = await request(app).get('/api/events');
    expect(publicList.status).toBe(200);
    expect(publicList.body.events).toHaveLength(0);

    const draftDetail = await request(app).get(`/api/events/${created.body.event.slug}`);
    expect(draftDetail.status).toBe(404);

    const orgList = await request(app)
      .get('/api/events/organizer/my-events')
      .set('Authorization', `Bearer ${org.token}`);
    expect(orgList.status).toBe(200);
    expect(orgList.body.events).toHaveLength(1);
    expect(orgList.body.events[0].title).toBe('Secret Draft Summit');
  });

  it('4. publishes a valid draft event and rejects publishing expired events', async () => {
    const org = await registerUser('org@campus.edu', 'organizer');
    const ev = await createPublishedEvent(org.token);
    expect(ev.status).toBe('Published');

    const expiredDraft = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${org.token}`)
      .send(
        buildEventPayload({
          title: 'Expired Deadline Event',
          registrationDeadline: new Date(Date.now() - 60_000).toISOString(),
        }),
      );
    const pubExpired = await request(app)
      .patch(`/api/events/${expiredDraft.body.event.id}/publish`)
      .set('Authorization', `Bearer ${org.token}`);
    expect(pubExpired.status).toBe(400);
  });

  it('5. allows owning organizer to update and delete an empty draft event', async () => {
    const org = await registerUser('org@campus.edu', 'organizer');
    const createRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${org.token}`)
      .send(buildEventPayload());
    const id = createRes.body.event.id;

    const patchRes = await request(app)
      .patch(`/api/events/${id}`)
      .set('Authorization', `Bearer ${org.token}`)
      .send({ capacity: 120, title: 'Updated Campus Hackathon' });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.event.capacity).toBe(120);

    const delRes = await request(app)
      .delete(`/api/events/${id}`)
      .set('Authorization', `Bearer ${org.token}`);
    expect(delRes.status).toBe(200);
  });

  it('6. blocks unauthorized organizers from modifying another organizer event', async () => {
    const orgA = await registerUser('orga@campus.edu', 'organizer');
    const orgB = await registerUser('orgb@campus.edu', 'organizer');
    const ev = await createPublishedEvent(orgA.token);

    expect(
      (
        await request(app)
          .patch(`/api/events/${ev.id}`)
          .set('Authorization', `Bearer ${orgB.token}`)
          .send({ title: 'Hijacked' })
      ).status,
    ).toBe(403);
    expect(
      (
        await request(app)
          .patch(`/api/events/${ev.id}/cancel`)
          .set('Authorization', `Bearer ${orgB.token}`)
      ).status,
    ).toBe(403);
  });

  it('7. supports searching published events', async () => {
    const org = await registerUser('org@campus.edu', 'organizer');
    await createPublishedEvent(org.token, { title: 'Robotics Build Lab', tags: ['Arduino'] });
    await createPublishedEvent(org.token, { title: 'Classical Music Night', category: 'Cultural' });

    const res = await request(app).get('/api/events?search=Robotics');
    expect(res.status).toBe(200);
    expect(res.body.events).toHaveLength(1);
    expect(res.body.events[0].title).toBe('Robotics Build Lab');
  });

  it('8. supports category and event mode filtering', async () => {
    const org = await registerUser('org@campus.edu', 'organizer');
    await createPublishedEvent(org.token, { category: 'Workshop', eventMode: 'Online', onlineMeetingUrl: 'https://meet.example.com/room' });
    await createPublishedEvent(org.token, { category: 'Sports', eventMode: 'Offline', title: 'Campus Cricket Cup' });

    const res = await request(app).get('/api/events?category=Workshop&mode=Online');
    expect(res.status).toBe(200);
    expect(res.body.events).toHaveLength(1);
    expect(res.body.events[0].category).toBe('Workshop');
    expect(res.body.events[0].onlineMeetingUrl).toBeUndefined();
  });

  it('9. supports date range filtering', async () => {
    const org = await registerUser('org@campus.edu', 'organizer');
    const dayTwo = futureIso(48);
    const dayTen = futureIso(240);

    await createPublishedEvent(org.token, {
      title: 'Soon Workshop',
      startDate: dayTwo,
      endDate: futureIso(52),
      registrationDeadline: futureIso(24),
    });
    await createPublishedEvent(org.token, {
      title: 'Later Seminar',
      startDate: dayTen,
      endDate: futureIso(244),
      registrationDeadline: futureIso(200),
    });

    const res = await request(app).get(`/api/events?from=${futureIso(100)}`);
    expect(res.status).toBe(200);
    expect(res.body.events).toHaveLength(1);
    expect(res.body.events[0].title).toBe('Later Seminar');
  });

  it('10. paginates published events cleanly', async () => {
    const org = await registerUser('org@campus.edu', 'organizer');
    for (let i = 1; i <= 5; i += 1) {
      await createPublishedEvent(org.token, { title: `Paginated Event ${i}` });
    }

    const page1 = await request(app).get('/api/events?page=1&limit=2');
    const page3 = await request(app).get('/api/events?page=3&limit=2');
    expect(page1.body.events).toHaveLength(2);
    expect(page1.body.pagination.total).toBe(5);
    expect(page1.body.pagination.totalPages).toBe(3);
    expect(page3.body.events).toHaveLength(1);
  });

  it('11. retrieves event details by slug without exposing private organizer fields', async () => {
    const org = await registerUser('org@campus.edu', 'organizer', 'Dr. Mehta');
    const ev = await createPublishedEvent(org.token, { contactEmail: 'secret-desk@campus.edu' });

    const pub = await request(app).get(`/api/events/${ev.slug}`);
    expect(pub.status).toBe(200);
    expect(pub.body.event.organizer.fullName).toBe('Dr. Mehta');
    expect(pub.body.event.contactEmail).toBeUndefined();
    expect(pub.body.event.bannerImagePublicId).toBeUndefined();

    const ownerView = await request(app)
      .get(`/api/events/${ev.id}`)
      .set('Authorization', `Bearer ${org.token}`);
    expect(ownerView.body.isOwner).toBe(true);
    expect(ownerView.body.event.contactEmail).toBe('secret-desk@campus.edu');
  });

  it('12. registers a student, increments registeredCount, and stores only ticket hash', async () => {
    const org = await registerUser('org@campus.edu', 'organizer');
    const student = await registerUser('stud@campus.edu', 'student', 'Priya Verma');
    const ev = await createPublishedEvent(org.token, { capacity: 10 });

    const regRes = await request(app)
      .post(`/api/events/${ev.id}/register`)
      .set('Authorization', `Bearer ${student.token}`);

    expect(regRes.status).toBe(201);
    expect(regRes.body.ticketCode).toMatch(/^cct_/);
    expect(regRes.body.remainingSeats).toBe(9);

    const dbReg = await Registration.findById(regRes.body.registration.id).select('+ticketTokenHash');
    expect(dbReg.ticketTokenHash).toHaveLength(64);
    expect(dbReg.ticketTokenHash).not.toBe(regRes.body.ticketCode);
  });

  it('13. prevents duplicate active registrations for the same student', async () => {
    const org = await registerUser('org@campus.edu', 'organizer');
    const student = await registerUser('stud@campus.edu', 'student');
    const ev = await createPublishedEvent(org.token);

    const first = await request(app)
      .post(`/api/events/${ev.id}/register`)
      .set('Authorization', `Bearer ${student.token}`);
    const dup = await request(app)
      .post(`/api/events/${ev.id}/register`)
      .set('Authorization', `Bearer ${student.token}`);

    expect(first.status).toBe(201);
    expect(dup.status).toBe(409);
    const updatedEv = await Event.findById(ev.id);
    expect(updatedEv.registeredCount).toBe(1);
  });

  it('14. rejects registration when capacity is exhausted', async () => {
    const org = await registerUser('org@campus.edu', 'organizer');
    const s1 = await registerUser('s1@campus.edu', 'student');
    const s2 = await registerUser('s2@campus.edu', 'student');
    const ev = await createPublishedEvent(org.token, { capacity: 1 });

    expect(
      (await request(app).post(`/api/events/${ev.id}/register`).set('Authorization', `Bearer ${s1.token}`)).status,
    ).toBe(201);
    expect(
      (await request(app).post(`/api/events/${ev.id}/register`).set('Authorization', `Bearer ${s2.token}`)).status,
    ).toBe(409);
  });

  it('15. enforces concurrency safety under simultaneous registration race (no overbooking)', async () => {
    const org = await registerUser('org@campus.edu', 'organizer');
    const ev = await createPublishedEvent(org.token, { capacity: 3 });

    const students = await Promise.all(
      Array.from({ length: 8 }, (_, idx) =>
        registerUser(`race.${idx}@campus.edu`, 'student', `Racer ${idx}`),
      ),
    );

    const results = await Promise.all(
      students.map((s) =>
        request(app)
          .post(`/api/events/${ev.id}/register`)
          .set('Authorization', `Bearer ${s.token}`),
      ),
    );

    const created = results.filter((r) => r.status === 201);
    const rejected = results.filter((r) => r.status === 409);
    expect(created).toHaveLength(3);
    expect(rejected).toHaveLength(5);

    const updatedEv = await Event.findById(ev.id);
    expect(updatedEv.registeredCount).toBe(3);
    expect(await Registration.countDocuments({ event: ev.id, registrationStatus: 'Confirmed' })).toBe(3);

    // Same student hammering 5 simultaneous requests creates exactly 1 registration.
    const ev2 = await createPublishedEvent(org.token, { title: 'Duplicate Race Event', capacity: 10 });
    const solo = await registerUser('solo@campus.edu', 'student');
    const soloResults = await Promise.all(
      Array.from({ length: 5 }, () =>
        request(app)
          .post(`/api/events/${ev2.id}/register`)
          .set('Authorization', `Bearer ${solo.token}`),
      ),
    );
    expect(soloResults.filter((r) => r.status === 201)).toHaveLength(1);
    expect((await Event.findById(ev2.id)).registeredCount).toBe(1);
  });

  it('16. cancels registration, releases seat, and allows safe re-registration', async () => {
    const org = await registerUser('org@campus.edu', 'organizer');
    const student = await registerUser('stud@campus.edu', 'student');
    const ev = await createPublishedEvent(org.token, { capacity: 1 });

    const reg = await request(app)
      .post(`/api/events/${ev.id}/register`)
      .set('Authorization', `Bearer ${student.token}`);
    const cancel = await request(app)
      .delete(`/api/events/${ev.id}/register`)
      .set('Authorization', `Bearer ${student.token}`);
    expect(cancel.status).toBe(200);
    expect((await Event.findById(ev.id)).registeredCount).toBe(0);

    const rereg = await request(app)
      .post(`/api/events/${ev.id}/register`)
      .set('Authorization', `Bearer ${student.token}`);
    expect(rereg.status).toBe(201);
    expect(rereg.body.ticketCode).not.toBe(reg.body.ticketCode);
    expect((await Event.findById(ev.id)).registeredCount).toBe(1);
  });

  it('17. prevents repeat cancellation from reducing capacity twice', async () => {
    const org = await registerUser('org@campus.edu', 'organizer');
    const student = await registerUser('stud@campus.edu', 'student');
    const ev = await createPublishedEvent(org.token, { capacity: 5 });

    await request(app).post(`/api/events/${ev.id}/register`).set('Authorization', `Bearer ${student.token}`);
    expect(
      (await request(app).delete(`/api/events/${ev.id}/register`).set('Authorization', `Bearer ${student.token}`)).status,
    ).toBe(200);
    expect(
      (await request(app).delete(`/api/events/${ev.id}/register`).set('Authorization', `Bearer ${student.token}`)).status,
    ).toBe(400);
    expect((await Event.findById(ev.id)).registeredCount).toBe(0);
  });

  it('18. lists student registered events by tab without leaking ticket secrets', async () => {
    const org = await registerUser('org@campus.edu', 'organizer');
    const student = await registerUser('stud@campus.edu', 'student');
    const ev = await createPublishedEvent(org.token);
    await request(app).post(`/api/events/${ev.id}/register`).set('Authorization', `Bearer ${student.token}`);

    const listRes = await request(app)
      .get('/api/registrations/me?tab=upcoming')
      .set('Authorization', `Bearer ${student.token}`);

    expect(listRes.status).toBe(200);
    expect(listRes.body.registrations).toHaveLength(1);
    expect(listRes.body.registrations[0].ticketCode).toBeUndefined();
    expect(listRes.body.registrations[0].ticketTokenHash).toBeUndefined();
  });

  it('19. retrieves digital ticket only for the owning student', async () => {
    const org = await registerUser('org@campus.edu', 'organizer');
    const s1 = await registerUser('s1@campus.edu', 'student');
    const s2 = await registerUser('s2@campus.edu', 'student');
    const ev = await createPublishedEvent(org.token);
    const reg = await request(app).post(`/api/events/${ev.id}/register`).set('Authorization', `Bearer ${s1.token}`);

    const ownerTicket = await request(app)
      .get(`/api/registrations/${reg.body.registration.id}/ticket`)
      .set('Authorization', `Bearer ${s1.token}`);
    expect(ownerTicket.status).toBe(200);
    expect(ownerTicket.body.ticket.ticketCode).toBe(reg.body.ticketCode);

    const otherTicket = await request(app)
      .get(`/api/registrations/${reg.body.registration.id}/ticket`)
      .set('Authorization', `Bearer ${s2.token}`);
    expect(otherTicket.status).toBe(403);
  });

  it('20. reissues ticket credential and immediately invalidates the old QR code', async () => {
    const org = await registerUser('org@campus.edu', 'organizer');
    const student = await registerUser('stud@campus.edu', 'student');
    const ev = await createPublishedEvent(org.token);
    const reg = await request(app).post(`/api/events/${ev.id}/register`).set('Authorization', `Bearer ${student.token}`);
    const oldCode = reg.body.ticketCode;

    const reissue = await request(app)
      .post(`/api/registrations/${reg.body.registration.id}/ticket/reissue`)
      .set('Authorization', `Bearer ${student.token}`);
    expect(reissue.status).toBe(200);
    const newCode = reissue.body.ticket.ticketCode;
    expect(newCode).not.toBe(oldCode);

    // Move event into active check-in window to prove old code fails & new code succeeds.
    await Event.updateOne(
      { _id: ev.id },
      { $set: { startDate: new Date(Date.now() + 30 * 60_000), endDate: futureIso(4) } },
    );

    const oldCheckIn = await request(app)
      .post(`/api/events/${ev.id}/attendance/check-in`)
      .set('Authorization', `Bearer ${org.token}`)
      .send({ ticketCode: oldCode });
    expect(oldCheckIn.status).toBe(404);

    const newCheckIn = await request(app)
      .post(`/api/events/${ev.id}/attendance/check-in`)
      .set('Authorization', `Bearer ${org.token}`)
      .send({ ticketCode: newCode });
    expect(newCheckIn.status).toBe(200);
  });

  it('21. rejects invalid ticket codes during check-in', async () => {
    const org = await registerUser('org@campus.edu', 'organizer');
    const ev = await createPublishedEvent(org.token);
    await Event.updateOne(
      { _id: ev.id },
      { $set: { startDate: new Date(Date.now() + 30 * 60_000), endDate: futureIso(4) } },
    );

    const res = await request(app)
      .post(`/api/events/${ev.id}/attendance/check-in`)
      .set('Authorization', `Bearer ${org.token}`)
      .send({ ticketCode: 'cct_invalid_ticket_code_000000000000000' });
    expect(res.status).toBe(404);
  });

  it('22. checks in a valid ticket atomically and updates live attendance stats', async () => {
    const org = await registerUser('org@campus.edu', 'organizer');
    const student = await registerUser('stud@campus.edu', 'student', 'Riya Sen');
    const ev = await createPublishedEvent(org.token);
    const reg = await request(app).post(`/api/events/${ev.id}/register`).set('Authorization', `Bearer ${student.token}`);

    await Event.updateOne(
      { _id: ev.id },
      { $set: { startDate: new Date(Date.now() + 30 * 60_000), endDate: futureIso(4) } },
    );

    const res = await request(app)
      .post(`/api/events/${ev.id}/attendance/check-in`)
      .set('Authorization', `Bearer ${org.token}`)
      .send({ ticketCode: reg.body.ticketCode });

    expect(res.status).toBe(200);
    expect(res.body.attendee.attendanceStatus).toBe('Checked In');
    expect(res.body.attendee.student.fullName).toBe('Riya Sen');
    expect(res.body.stats.checkedInCount).toBe(1);
    expect(res.body.stats.attendancePercentage).toBe(100);
  });

  it('23. rejects duplicate check-ins atomically (409 Conflict)', async () => {
    const org = await registerUser('org@campus.edu', 'organizer');
    const student = await registerUser('stud@campus.edu', 'student');
    const ev = await createPublishedEvent(org.token);
    const reg = await request(app).post(`/api/events/${ev.id}/register`).set('Authorization', `Bearer ${student.token}`);

    await Event.updateOne(
      { _id: ev.id },
      { $set: { startDate: new Date(Date.now() + 30 * 60_000), endDate: futureIso(4) } },
    );

    const [r1, r2] = await Promise.all([
      request(app)
        .post(`/api/events/${ev.id}/attendance/check-in`)
        .set('Authorization', `Bearer ${org.token}`)
        .send({ ticketCode: reg.body.ticketCode }),
      request(app)
        .post(`/api/events/${ev.id}/attendance/check-in`)
        .set('Authorization', `Bearer ${org.token}`)
        .send({ ticketCode: reg.body.ticketCode }),
    ]);

    expect([r1.status, r2.status].sort()).toEqual([200, 409]);
  });

  it('24. rejects check-in attempts by a different organizer', async () => {
    const orgA = await registerUser('orga@campus.edu', 'organizer');
    const orgB = await registerUser('orgb@campus.edu', 'organizer');
    const student = await registerUser('stud@campus.edu', 'student');
    const ev = await createPublishedEvent(orgA.token);
    const reg = await request(app).post(`/api/events/${ev.id}/register`).set('Authorization', `Bearer ${student.token}`);

    const res = await request(app)
      .post(`/api/events/${ev.id}/attendance/check-in`)
      .set('Authorization', `Bearer ${orgB.token}`)
      .send({ ticketCode: reg.body.ticketCode });
    expect(res.status).toBe(403);
  });

  it('25. rejects check-in for a cancelled registration', async () => {
    const org = await registerUser('org@campus.edu', 'organizer');
    const student = await registerUser('stud@campus.edu', 'student');
    const ev = await createPublishedEvent(org.token);
    const reg = await request(app).post(`/api/events/${ev.id}/register`).set('Authorization', `Bearer ${student.token}`);
    await request(app).delete(`/api/events/${ev.id}/register`).set('Authorization', `Bearer ${student.token}`);

    await Event.updateOne(
      { _id: ev.id },
      { $set: { startDate: new Date(Date.now() + 30 * 60_000), endDate: futureIso(4) } },
    );

    const res = await request(app)
      .post(`/api/events/${ev.id}/attendance/check-in`)
      .set('Authorization', `Bearer ${org.token}`)
      .send({ ticketCode: reg.body.ticketCode });
    expect(res.status).toBe(400);
  });

  it('26. computes real attendance statistics accurately', async () => {
    const org = await registerUser('org@campus.edu', 'organizer');
    const s1 = await registerUser('s1@campus.edu', 'student');
    const s2 = await registerUser('s2@campus.edu', 'student');
    const s3 = await registerUser('s3@campus.edu', 'student');
    const ev = await createPublishedEvent(org.token);

    const r1 = await request(app).post(`/api/events/${ev.id}/register`).set('Authorization', `Bearer ${s1.token}`);
    await request(app).post(`/api/events/${ev.id}/register`).set('Authorization', `Bearer ${s2.token}`);
    await request(app).post(`/api/events/${ev.id}/register`).set('Authorization', `Bearer ${s3.token}`);
    await request(app).delete(`/api/events/${ev.id}/register`).set('Authorization', `Bearer ${s3.token}`);

    await Event.updateOne(
      { _id: ev.id },
      { $set: { startDate: new Date(Date.now() + 30 * 60_000), endDate: futureIso(4) } },
    );
    await request(app)
      .post(`/api/events/${ev.id}/attendance/check-in`)
      .set('Authorization', `Bearer ${org.token}`)
      .send({ ticketCode: r1.body.ticketCode });

    const statsRes = await request(app)
      .get(`/api/events/${ev.id}/attendance/stats`)
      .set('Authorization', `Bearer ${org.token}`);
    expect(statsRes.status).toBe(200);
    expect(statsRes.body.stats).toEqual({
      totalRegistrations: 3,
      confirmedRegistrations: 2,
      cancelledRegistrations: 1,
      checkedInCount: 1,
      pendingAttendance: 1,
      attendancePercentage: 50,
    });
  });

  it('27. enforces organizer authorization on CSV export', async () => {
    const orgA = await registerUser('orga@campus.edu', 'organizer');
    const orgB = await registerUser('orgb@campus.edu', 'organizer');
    const student = await registerUser('stud@campus.edu', 'student');
    const ev = await createPublishedEvent(orgA.token);

    expect(
      (await request(app).get(`/api/events/${ev.id}/attendees/export`).set('Authorization', `Bearer ${student.token}`)).status,
    ).toBe(403);
    expect(
      (await request(app).get(`/api/events/${ev.id}/attendees/export`).set('Authorization', `Bearer ${orgB.token}`)).status,
    ).toBe(403);
  });

  it('28. neutralizes CSV formula injection when exporting attendee reports', async () => {
    const org = await registerUser('org@campus.edu', 'organizer');
    const student = await registerUser('formula@campus.edu', 'student', '=CMD("calc")');
    const ev = await createPublishedEvent(org.token);
    await request(app).post(`/api/events/${ev.id}/register`).set('Authorization', `Bearer ${student.token}`);

    const csvRes = await request(app)
      .get(`/api/events/${ev.id}/attendees/export`)
      .set('Authorization', `Bearer ${org.token}`);

    expect(csvRes.status).toBe(200);
    expect(csvRes.headers['content-type']).toContain('text/csv');
    expect(csvRes.text).toContain('"\'=CMD(""calc"")"');
  });

  it('29. validates event banner uploads (MIME, magic bytes, valid PNG, and removal)', async () => {
    const org = await registerUser('org@campus.edu', 'organizer');
    const ev = await createPublishedEvent(org.token);

    const badMime = await request(app)
      .post(`/api/events/${ev.id}/banner`)
      .set('Authorization', `Bearer ${org.token}`)
      .attach('banner', Buffer.from('<svg></svg>'), {
        filename: 'evil.svg',
        contentType: 'image/svg+xml',
      });
    expect(badMime.status).toBe(400);

    const spoof = await request(app)
      .post(`/api/events/${ev.id}/banner`)
      .set('Authorization', `Bearer ${org.token}`)
      .attach('banner', Buffer.from('not-a-real-png'), {
        filename: 'fake.png',
        contentType: 'image/png',
      });
    expect(spoof.status).toBe(400);

    const valid = await request(app)
      .post(`/api/events/${ev.id}/banner`)
      .set('Authorization', `Bearer ${org.token}`)
      .attach('banner', VALID_PNG_BUFFER, {
        filename: 'banner.png',
        contentType: 'image/png',
      });
    expect(valid.status).toBe(200);
    expect(valid.body.event.bannerImage).toContain('cloudinary.com');
    expect(valid.body.event.bannerImagePublicId).toBeUndefined();

    const del = await request(app)
      .delete(`/api/events/${ev.id}/banner`)
      .set('Authorization', `Bearer ${org.token}`);
    expect(del.status).toBe(200);
    expect(del.body.event.bannerImage).toBeNull();
    expect(deleteAssetSpy).toHaveBeenCalledWith('campusconnect/event-banners/b1');
  });

  it('30. enforces strict student vs organizer role separation across routes', async () => {
    const org = await registerUser('org@campus.edu', 'organizer');
    const student = await registerUser('stud@campus.edu', 'student');
    const ev = await createPublishedEvent(org.token);

    expect(
      (await request(app).post('/api/events').set('Authorization', `Bearer ${student.token}`).send(buildEventPayload())).status,
    ).toBe(403);
    expect(
      (await request(app).get('/api/events/organizer/my-events').set('Authorization', `Bearer ${student.token}`)).status,
    ).toBe(403);
    expect(
      (await request(app).post(`/api/events/${ev.id}/register`).set('Authorization', `Bearer ${org.token}`)).status,
    ).toBe(403);
    expect(
      (await request(app).get('/api/registrations/me').set('Authorization', `Bearer ${org.token}`)).status,
    ).toBe(403);
  });
});
