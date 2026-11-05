import { Module } from '@nestjs/common';
import { BlobService } from './blob.service.js';
import { FilesController } from './files.controller.js';
import { FilesService } from './files.service.js';

@Module({
  controllers: [FilesController],
  providers: [BlobService, FilesService],
  exports: [FilesService, BlobService],
})
export class FilesModule {}
