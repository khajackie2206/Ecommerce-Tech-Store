import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateAddressDto } from './create-address.dto.js';

// PATCH: name, phone and address, all optional.
// isDefault is left out on purpose: it has its own route (PATCH /addresses/:id/default),
// because changing it also changes another row.
export class UpdateAddressDto extends PartialType(
  OmitType(CreateAddressDto, ['isDefault'] as const),
) {}
