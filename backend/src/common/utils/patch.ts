import { BadRequestException } from '@nestjs/common';

// PATCH me jo fields database me NOT NULL hain unme null bhejna galat input hai (400), 500 nahi
export function rejectNulls<T extends object>(dto: T, fields: readonly (keyof T & string)[]): void {
  for (const field of fields) {
    if (dto[field] === null) throw new BadRequestException(`${field} must not be null`);
  }
}
