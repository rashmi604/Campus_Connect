import { Event } from '../models/Event.js';
import { Opportunity } from '../models/Opportunity.js';
import { Registration } from '../models/Registration.js';
import { User } from '../models/User.js';
import { buildCsvDocument } from '../utils/csvUtils.js';

const getMonthBuckets = (months = 6) => {
  const safeMonths = Math.min(24, Math.max(1, Number(months) || 6));
  const now = new Date();
  const buckets = [];

  for (let offset = safeMonths - 1; offset >= 0; offset -= 1) {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset, 1));
    const key = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
    const label = date.toLocaleString('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' });
    buckets.push({ key, label });
  }

  const startDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (safeMonths - 1), 1));
  return { buckets, startDate };
};

const fillMonthlySeries = (buckets, aggregatedRows = []) => {
  const lookup = new Map(aggregatedRows.map((row) => [row._id, row.count]));
  return buckets.map((bucket) => ({
    month: bucket.label,
    key: bucket.key,
    count: lookup.get(bucket.key) || 0,
  }));
};

const formatDistribution = (rows = []) =>
  rows.map((row) => ({ name: row._id || 'Unknown', count: row.count }));

export const getAdminDashboardOverview = async () => {
  const [
    userCounts,
    eventCounts,
    regCounts,
    oppCounts,
  ] = await Promise.all([
    User.aggregate([
      {
        $group: {
          _id: null,
          totalUsers: { $sum: 1 },
          totalStudents: { $sum: { $cond: [{ $eq: ['$role', 'student'] }, 1, 0] } },
          totalOrganizers: { $sum: { $cond: [{ $eq: ['$role', 'organizer'] }, 1, 0] } },
          totalAdmins: { $sum: { $cond: [{ $eq: ['$role', 'admin'] }, 1, 0] } },
          suspendedUsers: {
            $sum: { $cond: [{ $eq: ['$accountStatus', 'suspended'] }, 1, 0] },
          },
        },
      },
    ]),
    Event.aggregate([
      {
        $group: {
          _id: null,
          totalEvents: { $sum: 1 },
          publishedEvents: { $sum: { $cond: [{ $eq: ['$status', 'Published'] }, 1, 0] } },
          draftEvents: { $sum: { $cond: [{ $eq: ['$status', 'Draft'] }, 1, 0] } },
          cancelledEvents: { $sum: { $cond: [{ $eq: ['$status', 'Cancelled'] }, 1, 0] } },
        },
      },
    ]),
    Registration.aggregate([
      {
        $group: {
          _id: null,
          totalRegistrations: { $sum: 1 },
          confirmedRegistrations: {
            $sum: { $cond: [{ $eq: ['$registrationStatus', 'Confirmed'] }, 1, 0] },
          },
          checkedInCount: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$registrationStatus', 'Confirmed'] },
                    { $eq: ['$attendanceStatus', 'Checked In'] },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
    ]),
    Opportunity.aggregate([
      {
        $group: {
          _id: null,
          totalOpportunities: { $sum: 1 },
          approvedOpportunities: {
            $sum: { $cond: [{ $eq: ['$moderationStatus', 'Approved'] }, 1, 0] },
          },
          pendingModeration: {
            $sum: { $cond: [{ $eq: ['$moderationStatus', 'Pending'] }, 1, 0] },
          },
        },
      },
    ]),
  ]);

  const u = userCounts[0] || {};
  const e = eventCounts[0] || {};
  const r = regCounts[0] || {};
  const o = oppCounts[0] || {};

  const confirmedRegistrations = r.confirmedRegistrations || 0;
  const checkedInCount = r.checkedInCount || 0;

  return {
    kpis: {
      totalUsers: u.totalUsers || 0,
      totalStudents: u.totalStudents || 0,
      totalOrganizers: u.totalOrganizers || 0,
      totalAdmins: u.totalAdmins || 0,
      suspendedUsers: u.suspendedUsers || 0,
      totalEvents: e.totalEvents || 0,
      publishedEvents: e.publishedEvents || 0,
      draftEvents: e.draftEvents || 0,
      cancelledEvents: e.cancelledEvents || 0,
      totalRegistrations: r.totalRegistrations || 0,
      confirmedRegistrations,
      checkedInCount,
      attendanceRate:
        confirmedRegistrations > 0
          ? Math.round((checkedInCount / confirmedRegistrations) * 100)
          : 0,
      totalOpportunities: o.totalOpportunities || 0,
      approvedOpportunities: o.approvedOpportunities || 0,
      pendingModeration: o.pendingModeration || 0,
    },
  };
};

export const getUserAnalytics = async (months = 6) => {
  const { buckets, startDate } = getMonthBuckets(months);

  const [growthRows, roleRows, statusRows] = await Promise.all([
    User.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt', timezone: 'UTC' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
    User.aggregate([
      { $group: { _id: '$accountStatus', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
  ]);

  return {
    months: buckets.length,
    monthlyGrowth: fillMonthlySeries(buckets, growthRows),
    roleDistribution: formatDistribution(roleRows),
    statusDistribution: formatDistribution(statusRows),
  };
};

export const getEventAnalytics = async (months = 6) => {
  const { buckets, startDate } = getMonthBuckets(months);

  const [creationRows, categoryRows, statusRows] = await Promise.all([
    Event.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt', timezone: 'UTC' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Event.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Event.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
  ]);

  return {
    months: buckets.length,
    monthlyCreation: fillMonthlySeries(buckets, creationRows),
    categoryDistribution: formatDistribution(categoryRows),
    statusDistribution: formatDistribution(statusRows),
  };
};

export const getRegistrationAnalytics = async (months = 6) => {
  const { buckets, startDate } = getMonthBuckets(months);

  const [trendRows, statusRows] = await Promise.all([
    Registration.aggregate([
      { $match: { registeredAt: { $gte: startDate } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$registeredAt', timezone: 'UTC' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Registration.aggregate([
      { $group: { _id: '$registrationStatus', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
  ]);

  return {
    months: buckets.length,
    monthlyRegistrations: fillMonthlySeries(buckets, trendRows),
    statusDistribution: formatDistribution(statusRows),
  };
};

export const getAttendanceAnalytics = async (months = 6) => {
  const { buckets, startDate } = getMonthBuckets(months);

  const [trendRows, statusRows] = await Promise.all([
    Registration.aggregate([
      {
        $match: {
          registrationStatus: 'Confirmed',
          attendanceStatus: 'Checked In',
          checkedInAt: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$checkedInAt', timezone: 'UTC' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Registration.aggregate([
      { $match: { registrationStatus: 'Confirmed' } },
      { $group: { _id: '$attendanceStatus', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
  ]);

  return {
    months: buckets.length,
    monthlyCheckIns: fillMonthlySeries(buckets, trendRows),
    attendanceDistribution: formatDistribution(statusRows),
  };
};

export const getOpportunityAnalytics = async (months = 6) => {
  const { buckets, startDate } = getMonthBuckets(months);

  const [monthlyRows, categoryRows, moderationRows, modeRows] = await Promise.all([
    Opportunity.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt', timezone: 'UTC' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Opportunity.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Opportunity.aggregate([
      { $group: { _id: '$moderationStatus', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Opportunity.aggregate([
      { $group: { _id: '$mode', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
  ]);

  return {
    months: buckets.length,
    monthlyOpportunities: fillMonthlySeries(buckets, monthlyRows),
    categoryDistribution: formatDistribution(categoryRows),
    moderationDistribution: formatDistribution(moderationRows),
    modeDistribution: formatDistribution(modeRows),
  };
};

export const exportAdminUsersCsv = async () => {
  const users = await User.find({})
    .select('fullName email role college course yearOfStudy accountStatus createdAt')
    .sort({ createdAt: -1 })
    .lean();

  return buildCsvDocument(
    ['Full Name', 'Email', 'Role', 'College', 'Course', 'Year of Study', 'Account Status', 'Joined'],
    users.map((u) => [
      u.fullName,
      u.email,
      u.role,
      u.college || '',
      u.course || '',
      u.yearOfStudy || '',
      u.accountStatus,
      u.createdAt ? new Date(u.createdAt).toISOString() : '',
    ]),
  );
};

export const exportAdminEventsCsv = async () => {
  const events = await Event.find({})
    .populate('organizer', 'fullName email')
    .sort({ createdAt: -1 })
    .lean();

  return buildCsvDocument(
    [
      'Title',
      'Category',
      'Mode',
      'Status',
      'Organizer',
      'Start Date',
      'Capacity',
      'Registered',
    ],
    events.map((e) => [
      e.title,
      e.category,
      e.eventMode,
      e.status,
      e.organizer?.fullName || '',
      e.startDate ? new Date(e.startDate).toISOString() : '',
      e.capacity,
      e.registeredCount || 0,
    ]),
  );
};

export const exportAdminOpportunitiesCsv = async () => {
  const opportunities = await Opportunity.find({})
    .sort({ createdAt: -1 })
    .lean();

  return buildCsvDocument(
    [
      'Title',
      'Organization',
      'Category',
      'Mode',
      'Moderation Status',
      'Publication Status',
      'Deadline',
    ],
    opportunities.map((o) => [
      o.title,
      o.organization,
      o.category,
      o.mode,
      o.moderationStatus,
      o.publicationStatus,
      o.applicationDeadline ? new Date(o.applicationDeadline).toISOString() : '',
    ]),
  );
};
