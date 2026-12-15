import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { DataSource, Like } from 'typeorm';
import { AppModule } from './../src/app.module.js';
import { configureApp } from './../src/app.setup.js';
import { Banner } from './../src/banners/banner.entity.js';
import { bearer } from './auth-helper.js';

// The smallest valid PNG (1x1 pixel)
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC',
  'base64',
);

describe('Banners (e2e)', () => {
  let app: INestApplication<App>;
  let admin: string;
  // Every banner made here starts with this title, so afterAll can clean up
  const prefix = `E2E banner ${Date.now()}`;
  const day = 24 * 60 * 60 * 1000;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
    admin = await bearer(app, 'admin');
  });

  afterAll(async () => {
    await app
      .get(DataSource)
      .getRepository(Banner)
      .delete({ title: Like(`${prefix}%`) });
    await app.close();
  });

  // POST /admin/banners as admin, returns the created banner
  async function createBanner(data: Record<string, unknown>) {
    const res = await request(app.getHttpServer())
      .post('/api/v1/admin/banners')
      .set('Authorization', admin)
      .send({ imageUrl: '/images/banners/test.svg', ...data })
      .expect(201);
    return res.body as Banner;
  }

  it('the admin routes need an admin', async () => {
    await request(app.getHttpServer()).get('/api/v1/admin/banners').expect(401);
    await request(app.getHttpServer())
      .get('/api/v1/admin/banners')
      .set('Authorization', await bearer(app, 'customer'))
      .expect(403);
  });

  it('the shop only gets active banners inside their date range', async () => {
    const live = await createBanner({
      title: `${prefix} live`,
      titleEn: 'Live',
    });
    const hidden = await createBanner({
      title: `${prefix} hidden`,
      isActive: false,
    });
    const expired = await createBanner({
      title: `${prefix} expired`,
      startsAt: new Date(Date.now() - 3 * day).toISOString(),
      endsAt: new Date(Date.now() - day).toISOString(),
    });
    const future = await createBanner({
      title: `${prefix} future`,
      startsAt: new Date(Date.now() + day).toISOString(),
    });

    const res = await request(app.getHttpServer())
      .get('/api/v1/banners')
      .expect(200);
    const ids = (res.body as Banner[]).map((banner) => banner.id);
    expect(ids).toContain(live.id);
    expect(ids).not.toContain(hidden.id);
    expect(ids).not.toContain(expired.id);
    expect(ids).not.toContain(future.id);

    // The admin list shows all of them
    const all = await request(app.getHttpServer())
      .get('/api/v1/admin/banners')
      .set('Authorization', admin)
      .expect(200);
    const allIds = (all.body as Banner[]).map((banner) => banner.id);
    expect(allIds).toEqual(
      expect.arrayContaining([live.id, hidden.id, expired.id, future.id]),
    );
  });

  it('validates the dates and the links', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/admin/banners')
      .set('Authorization', admin)
      .send({
        title: `${prefix} bad`,
        imageUrl: 'javascript:alert(1)',
        linkUrl: 'javascript:alert(1)',
      })
      .expect(400);
    expect(res.body.message).toEqual(
      expect.arrayContaining([
        'Ảnh banner không hợp lệ',
        'Liên kết phải bắt đầu bằng / hoặc http(s)://',
      ]),
    );

    const dates = await request(app.getHttpServer())
      .post('/api/v1/admin/banners')
      .set('Authorization', admin)
      .send({
        title: `${prefix} dates`,
        imageUrl: '/images/banners/test.svg',
        startsAt: '2026-12-10T00:00:00Z',
        endsAt: '2026-12-01T00:00:00Z',
      })
      .expect(400);
    expect(dates.body.message).toBe('Ngày kết thúc phải sau ngày bắt đầu');
  });

  it('checks the dates of an update against the ones already saved', async () => {
    const banner = await createBanner({
      title: `${prefix} patch dates`,
      startsAt: '2026-12-20T00:00:00Z',
      endsAt: '2026-12-31T00:00:00Z',
    });
    const patch = (body: Record<string, unknown>) =>
      request(app.getHttpServer())
        .patch(`/api/v1/admin/banners/${banner.id}`)
        .set('Authorization', admin)
        .send(body);

    // Only endsAt is sent: compared with the saved startsAt (20/12)
    const before = await patch({ endsAt: '2026-12-19T00:00:00Z' }).expect(400);
    expect(before.body.message).toBe('Ngày kết thúc phải sau ngày bắt đầu');
    // Equal is not "after" either
    await patch({ endsAt: '2026-12-20T00:00:00Z' }).expect(400);
    // Only startsAt is sent: compared with the saved endsAt (31/12)
    await patch({ startsAt: '2027-01-05T00:00:00Z' }).expect(400);

    // Clearing the end (null = no limit) makes any start valid
    const cleared = await patch({
      startsAt: '2027-01-05T00:00:00Z',
      endsAt: null,
    }).expect(200);
    expect((cleared.body as Banner).endsAt).toBeNull();
  });

  it('uploads an image, swaps it on update and deletes it with the banner', async () => {
    const upload = await request(app.getHttpServer())
      .post('/api/v1/admin/banners/image')
      .set('Authorization', admin)
      .attach('file', PNG, 'banner.png')
      .expect(201);
    expect(upload.body.url).toMatch(/^\/uploads\/banners\/[0-9a-f-]{36}\.png$/);
    const onDisk = (url: string) =>
      resolve('uploads', url.slice('/uploads/'.length));
    expect(existsSync(onDisk(upload.body.url))).toBe(true);

    const banner = await createBanner({
      title: `${prefix} upload`,
      imageUrl: upload.body.url,
    });

    // A second upload replaces the first: the old file is deleted
    const second = await request(app.getHttpServer())
      .post('/api/v1/admin/banners/image')
      .set('Authorization', admin)
      .attach('file', PNG, 'banner2.png')
      .expect(201);
    const updated = await request(app.getHttpServer())
      .patch(`/api/v1/admin/banners/${banner.id}`)
      .set('Authorization', admin)
      .send({ imageUrl: second.body.url, sortOrder: 5 })
      .expect(200);
    expect(updated.body.sortOrder).toBe(5);
    expect(existsSync(onDisk(upload.body.url))).toBe(false);

    await request(app.getHttpServer())
      .delete(`/api/v1/admin/banners/${banner.id}`)
      .set('Authorization', admin)
      .expect(204);
    expect(existsSync(onDisk(second.body.url))).toBe(false);
    await request(app.getHttpServer())
      .get(`/api/v1/admin/banners/${banner.id}`)
      .set('Authorization', admin)
      .expect(404);
  });
});
