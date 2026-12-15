import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { DataSource, In } from 'typeorm';
import { AppModule } from './../src/app.module.js';
import { configureApp } from './../src/app.setup.js';
import { User } from './../src/users/user.entity.js';

// Address book against the real PostgreSQL: the partial unique index, the cascade
// and the ValidationPipe are only checked for real here, not in the unit tests.
// Needs the Addresses table: npm run db:migrate (or db:reset).
describe('Addresses (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  // Two customers: Bình owns the addresses, An tries to touch them
  const emails = [
    `addresses-e2e-binh-${Date.now()}@test.local`,
    `addresses-e2e-an-${Date.now()}@test.local`,
  ];
  let binh: string;
  let an: string;

  const address = (n: number) => ({
    recipientName: `Người nhận ${n}`,
    phone: '0901234567',
    addressLine: `${n} Đường Test, Quận 1, TP.HCM`,
  });

  const http = () => request(app.getHttpServer());
  const list = (token: string) =>
    http().get('/api/v1/addresses').set('Authorization', `Bearer ${token}`);
  const add = (token: string, body: object) =>
    http()
      .post('/api/v1/addresses')
      .set('Authorization', `Bearer ${token}`)
      .send(body);

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
    dataSource = app.get(DataSource);

    // Real accounts: Addresses.userId is a foreign key to Users
    const tokens = await Promise.all(
      emails.map(async (email) => {
        const res = await http()
          .post('/api/v1/auth/register')
          .send({ email, password: 'matkhau123', fullName: 'Người Test' });
        return res.body.accessToken as string;
      }),
    );
    [binh, an] = tokens;
  });

  afterAll(async () => {
    // Their addresses go too: FK_Addresses_Users has ON DELETE CASCADE
    await dataSource.getRepository(User).delete({ email: In(emails) });
    await app.close();
  });

  it('needs a login', () => {
    return http().get('/api/v1/addresses').expect(401);
  });

  it('starts empty', async () => {
    const res = await list(binh).expect(200);
    expect(res.body).toEqual([]);
  });

  it('refuses invalid data with one message per problem', async () => {
    const res = await add(binh, {
      recipientName: '   ',
      phone: '12345',
      addressLine: 'ngắn',
    }).expect(400);
    expect(res.body.message).toEqual(
      expect.arrayContaining([
        'Tên người nhận tối thiểu 2 ký tự',
        'Số điện thoại phải gồm 10 số, bắt đầu bằng 0',
        'Địa chỉ tối thiểu 10 ký tự',
      ]),
    );
  });

  it('makes the first address the default and trims the text', async () => {
    const res = await add(binh, {
      ...address(1),
      recipientName: '  Người nhận 1  ',
    }).expect(201);
    expect(res.body).toMatchObject({
      recipientName: 'Người nhận 1',
      isDefault: true,
    });
  });

  it('moves the default to a new address sent with isDefault: true', async () => {
    await add(binh, address(2)).expect(201);
    const third = await add(binh, { ...address(3), isDefault: true }).expect(
      201,
    );

    const res = await list(binh).expect(200);
    // Exactly one default, listed first
    expect(
      res.body.filter((a: { isDefault: boolean }) => a.isDefault),
    ).toHaveLength(1);
    expect(res.body[0].id).toBe(third.body.id);
  });

  it('refuses isDefault in PATCH (it has its own route)', async () => {
    const [first] = (await list(binh)).body;
    await http()
      .patch(`/api/v1/addresses/${first.id}`)
      .set('Authorization', `Bearer ${binh}`)
      .send({ isDefault: true })
      .expect(400);
  });

  it("answers 404 when someone touches another user's address", async () => {
    const [first] = (await list(binh)).body;
    const auth = { Authorization: `Bearer ${an}` };

    await http()
      .patch(`/api/v1/addresses/${first.id}`)
      .set(auth)
      .send({ phone: '0999999999' })
      .expect(404);
    await http()
      .patch(`/api/v1/addresses/${first.id}/default`)
      .set(auth)
      .expect(404);
    await http().delete(`/api/v1/addresses/${first.id}`).set(auth).expect(404);
    // And An's own list stays empty
    expect((await list(an)).body).toEqual([]);
  });

  it('allows 5 addresses, the 6th answers 409 (in English when asked)', async () => {
    await add(binh, address(4)).expect(201);
    await add(binh, address(5)).expect(201);

    const res = await add(binh, address(6))
      .set('Accept-Language', 'en')
      .expect(409);
    expect(res.body.message).toBe('You can save at most 5 addresses');
  });

  it('deleting the default makes the newest remaining address the default', async () => {
    const before = (await list(binh)).body;
    const oldDefault = before[0];

    await http()
      .delete(`/api/v1/addresses/${oldDefault.id}`)
      .set('Authorization', `Bearer ${binh}`)
      .expect(204);

    const after = (await list(binh)).body;
    expect(after).toHaveLength(4);
    // Address 5 was added last
    expect(after[0]).toMatchObject({
      recipientName: 'Người nhận 5',
      isDefault: true,
    });
  });
});
