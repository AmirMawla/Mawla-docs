import type { DocumentListItemDTO } from "@/domain/types";
import type { DocumentService } from "@/services/document.service";
import type { FileParserRegistry } from "@/services/parsers/file-parser.registry";

export class ImportService {
  constructor(
    private readonly parserRegistry: FileParserRegistry,
    private readonly documentService: DocumentService
  ) {}

  async importFile(input: {
    userId: string;
    filename: string;
    size: number;
    rawText?: string;
    buffer?: Buffer;
  }): Promise<DocumentListItemDTO & { content: string }> {
    const parsed = await this.parserRegistry.parse(
      input.filename,
      input.size,
      input.rawText ?? "",
      input.buffer
    );

    return this.documentService.create({
      userId: input.userId,
      title: parsed.title,
      content: parsed.content,
      summary: `Imported from ${input.filename}`,
    });
  }
}
