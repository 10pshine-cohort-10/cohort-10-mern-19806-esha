import { expect } from 'chai';
import jwt from 'jsonwebtoken';
import { createAuthService } from '../../src/services/authService';
import { AppError } from '../../src/utils/AppError';
import { fakeUserRepository } from '../helpers/fakes';

const SECRET = 'unit_test_secret_that_is_long_enough_123456';
const newService = () => {
  const repo = fakeUserRepository();
  return { repo, auth: createAuthService(repo, { jwtSecret: SECRET, bcryptRounds: 4 }) };
};

async function expectAppError(promise: Promise<unknown>, code: string) {
  try {
    await promise;
    expect.fail('expected an error');
  } catch (err) {
    expect(err).to.be.instanceOf(AppError);
    expect((err as AppError).code).to.equal(code);
  }
}

describe('authService', () => {
  it('signs up a user, hashes the password and never returns the hash', async () => {
    const { repo, auth } = newService();
    const { user, token } = await auth.signup({ name: ' Esha ', email: 'Esha@Example.com', password: 'secret123' });
    expect(user).to.include({ name: 'Esha', email: 'esha@example.com' });
    expect(user).to.not.have.property('passwordHash');
    expect(repo.rows[0].passwordHash).to.not.equal('secret123');
    expect(auth.verifyToken(token).sub).to.equal(user.id);
  });

  it('refuses a second account with the same email', async () => {
    const { auth } = newService();
    await auth.signup({ name: 'A', email: 'a@x.com', password: 'secret123' });
    await expectAppError(auth.signup({ name: 'B', email: 'A@x.com', password: 'secret123' }), 'EMAIL_TAKEN');
  });

  it('turns a duplicate email caught by the database into EMAIL_TAKEN', async () => {
    const repo = fakeUserRepository();
    repo.create = async () => { throw Object.assign(new Error('duplicate key'), { code: '23505' }); };
    const auth = createAuthService(repo, { jwtSecret: SECRET, bcryptRounds: 4 });
    await expectAppError(auth.signup({ name: 'A', email: 'a@x.com', password: 'secret123' }), 'EMAIL_TAKEN');
  });

  it('logs in with the right password', async () => {
    const { auth } = newService();
    await auth.signup({ name: 'A', email: 'a@x.com', password: 'secret123' });
    const { user } = await auth.login({ email: 'a@x.com', password: 'secret123' });
    expect(user.email).to.equal('a@x.com');
  });

  it('gives the same error for a wrong password and an unknown email', async () => {
    const { auth } = newService();
    await auth.signup({ name: 'A', email: 'a@x.com', password: 'secret123' });
    await expectAppError(auth.login({ email: 'a@x.com', password: 'wrong999' }), 'INVALID_CREDENTIALS');
    await expectAppError(auth.login({ email: 'nobody@x.com', password: 'secret123' }), 'INVALID_CREDENTIALS');
  });

  it('rejects a tampered or foreign token', () => {
    const { auth } = newService();
    const foreign = jwt.sign({ sub: 'someone', email: 'x@x.com' }, 'a_completely_different_secret_value_987654');
    expect(() => auth.verifyToken('not-a-token')).to.throw(AppError);
    expect(() => auth.verifyToken(foreign)).to.throw(AppError);
  });

  it('getUser fails for a user that no longer exists', async () => {
    const { auth } = newService();
    await expectAppError(auth.getUser('00000000-0000-0000-0000-000000000000'), 'UNAUTHORIZED');
  });
});
