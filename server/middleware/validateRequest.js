import { ApiError } from '../utils/ApiError.js';

const formatZodIssues = (issues) =>
  issues.map((issue) => ({
    field: issue.path.join('.') || 'body',
    message: issue.message,
  }));

export const validateRequest = (schema, source = 'body') => {
  return (req, _res, next) => {
    const rawInput = source === 'body' ? req.body ?? {} : req[source] ?? {};
    const result = schema.safeParse(rawInput);

    if (!result.success) {
      const details = formatZodIssues(result.error.issues);
      const firstMessage = details[0]?.message || 'Validation failed';
      return next(new ApiError(400, firstMessage, details));
    }

    if (source === 'body') {
      req.body = result.data;
    } else {
      req.validated = req.validated || {};
      req.validated[source] = result.data;
    }

    return next();
  };
};
