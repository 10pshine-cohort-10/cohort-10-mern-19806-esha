import { expect } from 'chai';
import express from 'express';
import request from 'supertest';
import { createErrorHandler, notFoundHandler } from '../../src/middleware/errorHandler';
import { asyncHandler } from '../../src/utils/asyncHandler';
import { AppError } from '../../src/utils/AppError';

function appWith(route: express.RequestHandler, exposeStack = false) {
  const app = express();
  app.use(express.json());
  app.post('/boom', route);
  app.use(notFoundHandler);
  app.use(createErrorHandler({ exposeStack }));
  return app;
}

describe('global error handler', () => {
  it('sends a known AppError with its status and code', async () => {
    const app = appWith(asyncHandler(async () => { throw new AppError(409, 'EMAIL_TAKEN', 'Taken'); }));
    const res = await request(app).post('/boom');
    expect(res.status).to.equal(409);
    expect(res.body).to.deep.equal({ error: { code: 'EMAIL_TAKEN', message: 'Taken' } });
  });

  it('hides the details of an unexpected error', async () => {
    const app = appWith(asyncHandler(async () => { throw new Error('database password is hunter2'); }));
    const res = await request(app).post('/boom');
    expect(res.status).to.equal(500);
    expect(res.body.error.code).to.equal('INTERNAL_ERROR');
    expect(JSON.stringify(res.body)).to.not.contain('hunter2');
  });

  it('adds the stack only when told to (development)', async () => {
    const app = appWith(asyncHandler(async () => { throw new Error('dev only'); }), true);
    const res = await request(app).post('/boom');
    expect(res.body.error.stack).to.be.a('string');
  });

  it('answers broken JSON with a 400', async () => {
    const app = appWith((_req, res) => { res.json({ ok: true }); });
    const res = await request(app).post('/boom').set('content-type', 'application/json').send('{"oops"');
    expect(res.status).to.equal(400);
    expect(res.body.error.code).to.equal('BAD_REQUEST');
  });

  it('turns unknown routes into a 404', async () => {
    const res = await request(appWith((_req, res) => { res.end(); })).get('/nope');
    expect(res.status).to.equal(404);
    expect(res.body.error.code).to.equal('NOT_FOUND');
  });
});
