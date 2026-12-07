import { ValidationError } from "@/domain/errors/app.errors";
import {
  MAX_IMPORT_FILE_BYTES,
  type IFileParser,
  type ParsedDocumentFile,
} from "@/services/parsers/file-parser.interface";

export class FileParserRegistry {
  constructor(private readonly parsers: IFileParser[]) {}

  async parse(
    filename: string,
    size: number,
    rawText: string
  ): Promise<ParsedDocumentFile> {
    const parser = this.parsers.find((p) => p.supports(filename));
    if (!parser) {
      throw new ValidationError(
        "Unsupported file type. Only .txt and .md files are supported."
      );
    }

    if (size > MAX_IMPORT_FILE_BYTES) {
      throw new ValidationError("File exceeds maximum allowed size of 2MB.");
    }

    return parser.parse(filename, rawText);
  }
}
