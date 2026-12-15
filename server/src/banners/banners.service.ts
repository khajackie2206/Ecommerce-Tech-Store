import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UploadsService } from '../uploads/uploads.service.js';
import { Banner } from './banner.entity.js';
import type { CreateBannerDto } from './dto/create-banner.dto.js';
import type { UpdateBannerDto } from './dto/update-banner.dto.js';

@Injectable()
export class BannersService {
  constructor(
    @InjectRepository(Banner) private readonly bannersRepo: Repository<Banner>,
    private readonly uploads: UploadsService,
  ) {}

  // Home page: active banners whose time window contains "now", in display order
  findActive(now = new Date()): Promise<Banner[]> {
    return this.bannersRepo
      .createQueryBuilder('b')
      .where('b.isActive = true')
      .andWhere('(b.startsAt IS NULL OR b.startsAt <= :now)', { now })
      .andWhere('(b.endsAt IS NULL OR b.endsAt > :now)', { now })
      .orderBy('b.sortOrder', 'ASC')
      .addOrderBy('b.id', 'ASC')
      .getMany();
  }

  // Admin list: every banner, hidden and expired ones included
  findAll(): Promise<Banner[]> {
    return this.bannersRepo.find({ order: { sortOrder: 'ASC', id: 'ASC' } });
  }

  async findOne(id: number): Promise<Banner> {
    const banner = await this.bannersRepo.findOneBy({ id });
    if (!banner) throw new NotFoundException(`Không tìm thấy banner id=${id}`);
    return banner;
  }

  create(dto: CreateBannerDto): Promise<Banner> {
    this.checkDates(dto.startsAt, dto.endsAt);
    return this.bannersRepo.save(this.bannersRepo.create(dto));
  }

  async update(id: number, dto: UpdateBannerDto): Promise<Banner> {
    const banner = await this.findOne(id);
    const oldImage = banner.imageUrl;
    // Check the dates the row will have after the update (one side may not be sent)
    this.checkDates(
      dto.startsAt === undefined ? banner.startsAt : dto.startsAt,
      dto.endsAt === undefined ? banner.endsAt : dto.endsAt,
    );
    const saved = await this.bannersRepo.save(
      this.bannersRepo.merge(banner, dto),
    );
    // A new image replaced an uploaded one: delete the old file
    if (dto.imageUrl && dto.imageUrl !== oldImage) {
      await this.uploads.remove(oldImage);
    }
    return saved;
  }

  async remove(id: number): Promise<void> {
    const banner = await this.findOne(id);
    await this.bannersRepo.remove(banner);
    await this.uploads.remove(banner.imageUrl);
  }

  // Store the file; the admin form then sends the returned URL as imageUrl
  async uploadImage(file: Express.Multer.File): Promise<{ url: string }> {
    return { url: await this.uploads.save(file, 'banners') };
  }

  // Same rule as CK_Banners_dates, but with a clear message instead of a database error
  private checkDates(startsAt?: Date | null, endsAt?: Date | null): void {
    if (startsAt && endsAt && endsAt <= startsAt) {
      throw new BadRequestException('Ngày kết thúc phải sau ngày bắt đầu');
    }
  }
}
