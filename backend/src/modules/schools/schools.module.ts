import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersModule } from '../users/users.module';
import { School } from './school.entity';
import { SchoolsController } from './schools.controller';
import { SchoolsService } from './schools.service';

@Module({
  imports: [TypeOrmModule.forFeature([School]), UsersModule],
  controllers: [SchoolsController],
  providers: [SchoolsService],
  exports: [TypeOrmModule, SchoolsService],
})
export class SchoolsModule {}
