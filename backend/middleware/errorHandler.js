export function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, _req, res, _next) {
  if (err?.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: 'Uploaded file exceeds the 5 MB limit.' });
  }
  if (err?.name === 'ValidationError') {
    return res.status(400).json({
      error: 'Database validation error',
      details: Object.values(err.errors).map((e) => e.message),
    });
  }
  if (err?.code === 11000) {
    return res.status(409).json({
      error: 'A record with this unique identifier already exists.',
    });
  }

  const statusCode = err?.statusCode || 500;
  const message =
    statusCode >= 500 && process.env.NODE_ENV === 'production'
      ? 'An unexpected server error occurred.'
      : err?.message || 'An unexpected error occurred.';

  res.status(statusCode).json({
    error: message,
    ...(err?.code ? { code: err.code } : {}),
  });
}
