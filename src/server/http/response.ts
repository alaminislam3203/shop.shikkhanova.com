import { NextRequest, NextResponse } from 'next/server';

export class HttpError extends Error {
  statusCode: number;
  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function jsonOk<T>(data: T, message = 'Success', status = 200) {
  return NextResponse.json(
    {
      statusCode: status,
      message,
      data,
    },
    { status },
  );
}

export function jsonCreated<T>(data: T, message = 'Created') {
  return jsonOk(data, message, 201);
}

export function jsonRaw<T>(payload: T, status = 200) {
  return NextResponse.json(payload, { status });
}

export function handleRouteError(err: unknown) {
  if (err instanceof HttpError) {
    return NextResponse.json(
      {
        statusCode: err.statusCode,
        message: err.message,
      },
      { status: err.statusCode },
    );
  }

  const message =
    err instanceof Error ? err.message : 'Internal server error';
  console.error('[API Error]', err);
  return NextResponse.json(
    {
      statusCode: 500,
      message,
    },
    { status: 500 },
  );
}

export async function parseBody<T = Record<string, any>>(
  req: NextRequest,
): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    return {} as T;
  }
}
