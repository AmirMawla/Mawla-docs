export interface IContentSanitizer {
  sanitize(html: string): string;
}
