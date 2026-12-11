import { HttpError } from './response';

/** NestJS-style exception helpers (throw these inside route handlers / services). */
export const BadRequest = (message = 'Bad Request') => new HttpError(400, message);
export const Unauthorized = (message = 'Unauthorized') => new HttpError(401, message);
export const Forbidden = (message = 'Forbidden') => new HttpError(403, message);
export const NotFound = (message = 'Not Found') => new HttpError(404, message);
export const Conflict = (message = 'Conflict') => new HttpError(409, message);
export const InternalError = (message = 'Internal server error') => new HttpError(500, message);

export { HttpError };
