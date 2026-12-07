import type { CommentDTO } from "@/domain/types";

export interface ICommentRepository {
  findByDocumentId(documentId: string): Promise<CommentDTO[]>;
  create(input: {
    documentId: string;
    authorId: string;
    body: string;
  }): Promise<CommentDTO>;
  findByIdForDocument(
    commentId: string,
    documentId: string
  ): Promise<CommentDTO | null>;
  updateResolved(commentId: string, resolved: boolean): Promise<CommentDTO>;
}
