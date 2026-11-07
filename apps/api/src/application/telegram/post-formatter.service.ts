import { Injectable } from '@nestjs/common';

/**
 * Service that formats raw user text into a structured Telegram post.
 * Deterministic, no AI. Rules:
 *   - First non-empty line is treated as the title.
 *   - Title is wrapped in bold markdown.
 *   - Empty lines separate paragraphs.
 *   - Lines starting with '- ' become bullet points.
 *   - Lines starting with '##' become headings (markdown heading).
 */
@Injectable()
export class PostFormatterService {
  format(raw: string): string {
    const lines = raw.split(/\r?\n/).map(l => l.trim());
    const nonEmpty = lines.filter(l => l.length > 0);
    if (nonEmpty.length === 0) return '';
    const title = `*${nonEmpty[0]}*`;
    const bodyLines: string[] = [];
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      if (!line) {
        bodyLines.push(''); // paragraph break
        continue;
      }
      if (line.startsWith('- ')) {
        bodyLines.push(`• ${line.slice(2)}`);
      } else if (line.startsWith('##')) {
        bodyLines.push(`*${line.replace(/^##+\s*/, '')}*`);
      } else {
        bodyLines.push(line);
      }
    }
    const body = bodyLines.join('\n');
    return `${title}\n${body}`;
  }
}
