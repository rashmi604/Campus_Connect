import {
  getStudentDashboard,
  getStudentProfile,
  updateStudentProfile,
} from '../services/studentService.js';
import { sendSuccess } from '../utils/ApiResponse.js';

export const getProfile = async (req, res) => {
  const data = await getStudentProfile(req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Student profile retrieved successfully.',
    ...data,
  });
};

export const updateProfile = async (req, res) => {
  const data = await updateStudentProfile(req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Student profile updated successfully.',
    ...data,
  });
};

export const getDashboard = async (req, res) => {
  const data = await getStudentDashboard(req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Student dashboard overview retrieved successfully.',
    ...data,
  });
};
