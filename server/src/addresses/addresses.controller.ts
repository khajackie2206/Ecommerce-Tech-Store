import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { JwtPayload } from '../auth/jwt-payload.js';
import { AddressesService } from './addresses.service.js';
// Regular imports: ValidationPipe needs the DTO classes at runtime
import { CreateAddressDto } from './dto/create-address.dto.js';
import { UpdateAddressDto } from './dto/update-address.dto.js';

// /api/v1/addresses: the address book of the logged-in user.
// Not @Public(): every route needs a token, and the user id comes from it.
@ApiTags('Sổ địa chỉ')
@ApiUnauthorizedResponse({ description: 'Chưa đăng nhập' })
@Controller('addresses')
export class AddressesController {
  constructor(private readonly addresses: AddressesService) {}

  @ApiOperation({ summary: 'Địa chỉ của tôi, địa chỉ mặc định trước' })
  @Get()
  findMine(@CurrentUser() user: JwtPayload) {
    return this.addresses.findMine(user.sub);
  }

  @ApiOperation({
    summary: 'Thêm địa chỉ (tối đa 5; địa chỉ đầu tiên tự thành mặc định)',
  })
  @ApiBadRequestResponse({ description: 'Dữ liệu không hợp lệ' })
  @ApiConflictResponse({ description: 'Đã có 5 địa chỉ' })
  @Post()
  create(@CurrentUser() user: JwtPayload, @Body() dto: CreateAddressDto) {
    return this.addresses.create(user.sub, dto);
  }

  @ApiOperation({ summary: 'Sửa địa chỉ (gửi trường nào sửa trường đó)' })
  @ApiNotFoundResponse({ description: 'Không có địa chỉ này trong tài khoản' })
  @Patch(':id')
  update(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateAddressDto,
  ) {
    return this.addresses.update(user.sub, id, dto);
  }

  @ApiOperation({ summary: 'Đặt làm địa chỉ mặc định' })
  @ApiNotFoundResponse({ description: 'Không có địa chỉ này trong tài khoản' })
  @Patch(':id/default')
  setDefault(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.addresses.setDefault(user.sub, id);
  }

  @ApiOperation({
    summary:
      'Xoá địa chỉ (xoá địa chỉ mặc định thì địa chỉ mới nhất còn lại thành mặc định)',
  })
  @ApiNotFoundResponse({ description: 'Không có địa chỉ này trong tài khoản' })
  @Delete(':id')
  @HttpCode(204)
  remove(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.addresses.remove(user.sub, id);
  }
}
