import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

// "  Nguyễn Văn A  " -> "Nguyễn Văn A". Runs before the validators, so a value made
// only of spaces becomes "" and fails MinLength instead of being saved.
const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

// Body of POST /api/v1/addresses.
// Same rules as the shipping fields of CreateOrderDto (plus minimum lengths), because
// checkout copies an address straight into an order.
export class CreateAddressDto {
  @ApiProperty({ example: 'Trần Thị Bình' })
  @Transform(trim)
  @IsString({ message: 'Tên người nhận phải là chuỗi' })
  @MinLength(2, { message: 'Tên người nhận tối thiểu 2 ký tự' })
  @MaxLength(100, { message: 'Tên người nhận tối đa 100 ký tự' })
  recipientName: string;

  @ApiProperty({ example: '0901234567' })
  @Transform(trim)
  @Matches(/^0\d{9}$/, {
    message: 'Số điện thoại phải gồm 10 số, bắt đầu bằng 0',
  })
  phone: string;

  @ApiProperty({ example: '12 Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP.HCM' })
  @Transform(trim)
  @IsString({ message: 'Địa chỉ phải là chuỗi' })
  @MinLength(10, { message: 'Địa chỉ tối thiểu 10 ký tự' })
  @MaxLength(500, { message: 'Địa chỉ tối đa 500 ký tự' })
  addressLine: string;

  // true: becomes the default address (the old default loses it).
  // The first address of a user is always the default, whatever is sent here.
  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean({ message: 'isDefault phải là true hoặc false' })
  isDefault?: boolean;
}
