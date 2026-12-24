import {
  cancelStudentRegistration,
  getRegistrationTicket,
  listMyRegistrations,
  registerStudentForEvent,
  reissueRegistrationTicket,
} from '../services/registrationService.js';
import { sendSuccess } from '../utils/ApiResponse.js';

export const registerForEventHandler = async (req, res) => {
  const eventId = req.validated?.params?.eventId || req.params.eventId;
  const data = await registerStudentForEvent(req.user.id, eventId);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Successfully registered for this event.',
    ...data,
  });
};

export const cancelRegistrationHandler = async (req, res) => {
  const eventId = req.validated?.params?.eventId || req.params.eventId;
  const data = await cancelStudentRegistration(req.user.id, eventId);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Event registration cancelled and seat released.',
    ...data,
  });
};

export const listMyRegistrationsHandler = async (req, res) => {
  const query = req.validated?.query || req.query;
  const data = await listMyRegistrations(req.user.id, query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Registered events retrieved successfully.',
    ...data,
  });
};

export const getTicketHandler = async (req, res) => {
  const registrationId = req.validated?.params?.registrationId || req.params.registrationId;
  const data = await getRegistrationTicket(registrationId, req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Event ticket retrieved successfully.',
    ...data,
  });
};

export const reissueTicketHandler = async (req, res) => {
  const registrationId = req.validated?.params?.registrationId || req.params.registrationId;
  const data = await reissueRegistrationTicket(registrationId, req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'A new ticket credential has been issued and the previous ticket is revoked.',
    ...data,
  });
};
