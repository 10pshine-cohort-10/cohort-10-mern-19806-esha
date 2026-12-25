import { expect } from 'chai';
import request from 'supertest';
import { createApp } from '../../src/app';
import { resetDatabase } from '../helpers/db';

const app = createApp({ bcryptRounds: 4, authRateLimit: 1000 });
const user = { name: 'Esha', email: 'esha@margin.app', password: 'notes2026' };

describe('auth routes', () => {
  beforeEach(resetDatabase);

  it('signs up, sets an httpOnly cookie and returns the user', async () => {
    const res = await request(app).post('/api/auth/signup').send(user);
    expect(res.status).to.equal(201);
    expect(res.body.user).to.include({ name: 'Esha', email: 'esha@margin.app' });
    expect(res.body.user).to.not.have.property('passwordHash');
    const cookie = String(res.headers['set-cookie']);
    expect(cookie).to.contain('margin_token=').and.to.contain('HttpOnly').and.to.contain('SameSite=Lax');
  });

  it('rejects a duplicate email with 409', async () => {
    await request(app).post('/api/auth/signup').send(user);
    const res = await request(app).post('/api/auth/signup').send({ ...user, email: 'ESHA@margin.app' });
    expect(res.status).to.equal(409);
    expect(res.body.error.code).to.equal('EMAIL_TAKEN');
  });

  it('rejects invalid signup input with 400 and field details', async () => {
    const res = await request(app).post('/api/auth/signup').send({ name: '', email: 'nope', password: '1' });
    expect(res.status).to.equal(400);
    expect(res.body.error.code).to.equal('VALIDATION_ERROR');
    expect(res.body.error.details).to.be.an('array').that.is.not.empty;
  });

  it('logs in, reads /me with the cookie, then logs out', async () => {
    await request(app).post('/api/auth/signup').send(user);
    const agent = request.agent(app);
    const login = await agent.post('/api/auth/login').send({ email: user.email, password: user.password });
    expect(login.status).to.equal(200);
    const me = await agent.get('/api/auth/me');
    expect(me.status).to.equal(200);
    expect(me.body.user.email).to.equal(user.email);
    const out = await agent.post('/api/auth/logout');
    expect(out.status).to.equal(204);
    expect((await agent.get('/api/auth/me')).status).to.equal(401);
  });

  it('refuses a wrong password with a generic message', async () => {
    await request(app).post('/api/auth/signup').send(user);
    const res = await request(app).post('/api/auth/login').send({ email: user.email, password: 'wrong1234' });
    expect(res.status).to.equal(401);
    expect(res.body.error.message).to.equal('Email or password is incorrect');
  });

  it('blocks too many login attempts', async () => {
    const strict = createApp({ bcryptRounds: 4, authRateLimit: 2 });
    for (let i = 0; i < 2; i++) await request(strict).post('/api/auth/login').send({ email: 'a@b.com', password: 'x1234567' });
    const res = await request(strict).post('/api/auth/login').send({ email: 'a@b.com', password: 'x1234567' });
    expect(res.status).to.equal(429);
  });

  it('answers the health check', async () => {
    const res = await request(app).get('/api/health');
    expect(res.body).to.deep.equal({ status: 'ok' });
  });
});
