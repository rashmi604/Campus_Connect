export const sendSuccess = (res, { statusCode = 200, message = 'Success', ...payload } = {}) => {
  return res.status(statusCode).json({
    success: true,
    message,
    ...payload,
  });
};
