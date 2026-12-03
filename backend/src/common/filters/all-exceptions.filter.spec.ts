import { HttpException, HttpStatus } from '@nestjs/common';
import { AllExceptionsFilter } from './all-exceptions.filter.js';

describe('AllExceptionsFilter', () => {
  const createHost = () => {
    const json = vi.fn();
    const status = vi.fn().mockReturnValue({ json });
    const host = {
      switchToHttp: () => ({
        getRequest: () => ({ url: '/test' }),
        getResponse: () => ({ status }),
      }),
    };
    return { host, status, json };
  };

  it('formats an HttpException with a string message', () => {
    const filter = new AllExceptionsFilter();
    const { host, status, json } = createHost();

    filter.catch(new HttpException('Not found', HttpStatus.NOT_FOUND), host as never);

    expect(status).toHaveBeenCalledWith(404);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 404,
        message: 'Not found',
        error: 'Not Found',
        path: '/test',
        timestamp: expect.any(String),
      }),
    );
  });

  it('preserves validation message arrays', () => {
    const filter = new AllExceptionsFilter();
    const { host, json } = createHost();

    filter.catch(
      new HttpException({ message: ['name must be a string'] }, HttpStatus.BAD_REQUEST),
      host as never,
    );

    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 400,
        message: ['name must be a string'],
        error: 'Bad Request',
      }),
    );
  });

  it('hides unknown errors behind a generic response', () => {
    const filter = new AllExceptionsFilter();
    const { host, json } = createHost();

    filter.catch(new Error('database password leaked'), host as never);

    const body = json.mock.calls[0][0] as Record<string, unknown>;
    expect(body).toEqual({
      statusCode: 500,
      message: 'Internal server error',
      error: 'Internal Server Error',
      path: '/test',
      timestamp: expect.any(String),
    });
    expect(body).not.toHaveProperty('stack');
    expect(Object.keys(body)).toHaveLength(5);
  });
});
