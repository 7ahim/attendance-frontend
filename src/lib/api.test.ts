import { afterEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError, errorMessage } from './api';

function mockFetch(response: Response) {
  const fetchMock = vi.fn().mockResolvedValue(response);
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('api client', () => {
  it('adds the CSRF header to requests that change data, but not to reads', async () => {
    // A Response body can be read only once, so hand out a fresh one per call.
    const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(json({ user: {} })));
    vi.stubGlobal('fetch', fetchMock);
    await api.login('a@b.com', 'secret');
    const [, post] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(post.headers).toMatchObject({ 'X-Requested-With': 'XMLHttpRequest' });

    fetchMock.mockClear();
    await api.me();
    const [, get] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(get.headers).not.toHaveProperty('X-Requested-With');
  });

  it('deleteUser sends DELETE and accepts an empty 204 answer', async () => {
    const fetchMock = mockFetch(new Response(null, { status: 204 }));

    await expect(api.deleteUser('u1')).resolves.toBeUndefined();

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://localhost:3000/users/u1');
    expect(init.method).toBe('DELETE');
  });

  it('deleteUser turns an error answer into an ApiError', async () => {
    mockFetch(json({ error: 'You cannot delete your own account' }, 400));

    await expect(api.deleteUser('me')).rejects.toMatchObject({
      status: 400,
      message: 'You cannot delete your own account',
    });
  });

  it('always sends credentials and parses the JSON answer', async () => {
    const user = { id: '1', name: 'Eva', email: 'eva@x.com', role: 'employee', departmentId: null };
    const fetchMock = mockFetch(json({ user }));

    const result = await api.me();

    expect(result.user.name).toBe('Eva');
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://localhost:3000/auth/me');
    expect(init.credentials).toBe('include');
  });

  it('sends a JSON body on login', async () => {
    const fetchMock = mockFetch(json({ user: {} }));

    await api.login('a@b.com', 'secret');

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init.method).toBe('POST');
    expect(init.body).toBe(JSON.stringify({ email: 'a@b.com', password: 'secret' }));
  });

  it('leaves empty filters out of the URL', async () => {
    const fetchMock = mockFetch(json({ data: [], page: 1, limit: 50, total: 0 }));

    await api.myAttendance({ from: '2026-03-01', to: '', userId: undefined });

    const [url] = fetchMock.mock.calls[0] as [string];
    expect(url).toBe('http://localhost:3000/attendance/me?from=2026-03-01');
  });

  it('throws an ApiError carrying the backend message and status', async () => {
    mockFetch(json({ error: 'Invalid email or password' }, 401));

    const error = await api.login('a@b.com', 'wrong').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(401);
    expect((error as ApiError).message).toBe('Invalid email or password');
  });

  it('keeps validation details from a 400 answer', async () => {
    mockFetch(
      json({ error: 'Validation failed', details: [{ path: 'reason', message: 'Required' }] }, 400),
    );

    const error = (await api.createLeave({ startDate: 'a', endDate: 'b', reason: '' }).catch(
      (e: unknown) => e,
    )) as ApiError;

    expect(error.details).toEqual([{ path: 'reason', message: 'Required' }]);
  });

  it('turns a network failure into ApiError with status 0', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    const error = (await api.me().catch((e: unknown) => e)) as ApiError;

    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(0);
  });
});

describe('errorMessage', () => {
  it('gives friendly text for 403 and 429', () => {
    expect(errorMessage(new ApiError(403, 'Forbidden'))).toBe('You are not allowed to do this.');
    expect(errorMessage(new ApiError(429, 'x'))).toMatch(/too many attempts/i);
  });

  it('passes other backend messages through and hides unknown errors', () => {
    expect(errorMessage(new ApiError(409, 'Already checked in today'))).toBe(
      'Already checked in today',
    );
    expect(errorMessage(new Error('secret stack info'))).toBe(
      'Something went wrong. Please try again.',
    );
  });
});