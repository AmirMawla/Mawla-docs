import mammoth from "mammoth";
import { ValidationError } from "@/domain/errors/app.errors";
import type { IContentSanitizer } from "@/domain/services/content-sanitizer.interface";
import {
  formatFilenameAsTitle,
  type IFileParser,
  type ParsedDocumentFile,
} from "@/services/parsers/file-parser.interface";

export class DocxFileParser implements IFileParser {
  constructor(private readonly sanitizer: IContentSanitizer) {}

  supports(filename: string): boolean {
    return filename.toLowerCase().endsWith(".docx");
  }

  async parse(
    filename: string,
    _rawText: string,
    buffer?: Buffer
  ): Promise<ParsedDocumentFile> {
    if (!buffer || buffer.byteLength === 0) {
      throw new ValidationError("Uploaded .docx file is empty or unreadable.");
    }

    let html = "";
    try {
      const result = await mammoth.convertToHtml({ buffer });
      html = result.value ?? "";
    } catch {
      throw new ValidationError(
        "Unable to parse .docx archive. Ensure it is a valid Word document."
      );
    }

    const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
    const extracted = h1Match?.[1]
      ?.replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    const title = (extracted || formatFilenameAsTitle(filename)).slice(0, 120);
    const content = this.sanitizer.sanitize(html);

    return {
      title,
      content,
      extension: ".docx",
    };
  }
}
