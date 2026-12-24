import {
  checkInTicket,
  exportEventAttendeesCsv,
  getAttendanceStatsReport,
  listEventAttendance,
} from '../services/attendanceService.js';
import { sendSuccess } from '../utils/ApiResponse.js';

export const checkInHandler = async (req, res) => {
  const eventId = req.validated?.params?.eventId || req.params.eventId;
  const data = await checkInTicket(eventId, req.user, req.body.ticketCode);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Attendance checked in successfully.',
    ...data,
  });
};

export const getAttendanceHandler = async (req, res) => {
  const eventId = req.validated?.params?.eventId || req.params.eventId;
  const query = req.validated?.query || req.query;
  const data = await listEventAttendance(eventId, req.user, query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Event attendance records retrieved.',
    ...data,
  });
};

export const getAttendanceStatsHandler = async (req, res) => {
  const eventId = req.validated?.params?.eventId || req.params.eventId;
  const data = await getAttendanceStatsReport(eventId, req.user);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Attendance statistics retrieved.',
    ...data,
  });
};

export const exportAttendeesCsvHandler = async (req, res) => {
  const eventId = req.validated?.params?.eventId || req.params.eventId;
  const { filename, csvContent } = await exportEventAttendeesCsv(eventId, req.user);

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  return res.status(200).send(csvContent);
};
