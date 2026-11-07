import { Module } from '@nestjs/common';
import { SvgImageService } from './svg-image.service';

@Module({
  providers: [SvgImageService],
  exports: [SvgImageService],
})
export class ImageModule {}
