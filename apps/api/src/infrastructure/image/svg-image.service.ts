import { Injectable } from '@nestjs/common';
import sharp from 'sharp';
import { AppLogger } from '../logging/logger.service';
import { detectIsPersianRtl, resolveFontFamily } from './typography.config';

export interface RenderOptions {
  width: number;
  height: number;
  format?: 'png' | 'jpeg' | 'webp';
  quality?: number;
}

@Injectable()
export class SvgImageService {
  constructor(private readonly logger: AppLogger) {}

  buildTextSvg(
    text: string,
    width = 800,
    height = 400,
    backgroundColor = '#1e293b',
    textColor = '#f8fafc',
  ): string {
    this.logger.debug(
      `Generating SVG (${width}x${height}) for text length ${text.length}`,
      'SvgImageService',
    );
    const isRtl = detectIsPersianRtl(text);
    const fontFamily = resolveFontFamily(isRtl);
    const direction = isRtl ? 'rtl' : 'ltr';
    const textAnchor = isRtl ? 'end' : 'start';
    const xPos = isRtl ? width - 40 : 40;

    return `
      <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
        <rect width="100%" height="100%" fill="${backgroundColor}" rx="16" />
        <text
          x="${xPos}"
          y="${height / 2}"
          direction="${direction}"
          font-family="${fontFamily}"
          font-size="28"
          fill="${textColor}"
          text-anchor="${textAnchor}"
          dominant-baseline="middle"
        >
          ${this.escapeXml(text)}
        </text>
      </svg>
    `.trim();
  }

  async rasterizeSvg(svg: string, options: RenderOptions): Promise<Buffer> {
    const { width, height, format = 'png', quality = 90 } = options;
    const sharpInstance = sharp(Buffer.from(svg)).resize(width, height);

    switch (format) {
      case 'jpeg':
        return sharpInstance.jpeg({ quality }).toBuffer();
      case 'webp':
        return sharpInstance.webp({ quality }).toBuffer();
      case 'png':
      default:
        return sharpInstance.png().toBuffer();
    }
  }

  private escapeXml(unsafe: string): string {
    return unsafe.replace(/[<>&'"]/g, c => {
      switch (c) {
        case '<':
          return '&lt;';
        case '>':
          return '&gt;';
        case '&':
          return '&amp;';
        case "'":
          return '&apos;';
        case '"':
          return '&quot;';
        default:
          return c;
      }
    });
  }
}
