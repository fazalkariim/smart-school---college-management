import { Transform } from 'class-transformer';

// String field ke aage-peeche ki spaces hata deta hai (DTO me use hota hai)
export const Trim = () => Transform(({ value }) => (typeof value === 'string' ? value.trim() : value));
