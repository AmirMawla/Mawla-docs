import type { CommentDTO } from "@/domain/types";
import { prisma } from "@/lib/prisma";
import type { ICommentRepository } from "@/domain/repositories/comment.repository.interface";
import { mapCommentToDTO } from "@/infrastructure/persistence/mappers/comment.mapper";
import { PRISMA_USER_SELECT } from "@/infrastructure/persistence/mappers/user.mapper";

export class PrismaCommentRepository implements ICommentRepository {
  async create(input: {
    documentId: string;
    authorId: string;
    body: string;
  }): Promise<CommentDTO> {
    const comment = await prisma.comment.create({
      data: {
        documentId: input.documentId,
        authorId: input.authorId,
        body: input.body,
      },
      include: { author: { select: PRISMA_USER_SELECT } },
    });
    return mapCommentToDTO(comment);
  }

  async findByIdForDocument(
    commentId: string,
    documentId: string
  ): Promise<CommentDTO | null> {
    const comment = await prisma.comment.findFirst({
      where: { id: commentId, documentId },
      include: { author: { select: PRISMA_USER_SELECT } },
    });
    return comment ? mapCommentToDTO(comment) : null;
  }

  async updateResolved(
    commentId: string,
    resolved: boolean
  ): Promise<CommentDTO> {
    const comment = await prisma.comment.update({
      where: { id: commentId },
      data: { resolved },
      include: { author: { select: PRISMA_USER_SELECT } },
    });
    return mapCommentToDTO(comment);
  }
}
