import { Controller, Get } from '@nestjs/common';
import { CurrentUserId } from '../auth/auth.decorators.js';
import { PrismaService } from '../prisma/prisma.service.js';

export interface TreeFolder {
  id: string;
  name: string;
  parentId: string | null;
  updatedAt: Date;
}

export interface TreeNote {
  id: string;
  name: string;
  folderId: string | null;
  updatedAt: Date;
  size: number;
}

export interface Tree {
  folders: TreeFolder[];
  notes: TreeNote[];
}

@Controller('tree')
export class WorkspaceController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async tree(@CurrentUserId() userId: string): Promise<Tree> {
    const [folders, notes] = await Promise.all([
      this.prisma.folder.findMany({
        where: { userId },
        select: { id: true, name: true, parentId: true, updatedAt: true },
      }),
      // octet_length(content) measures the note's size without pulling its (possibly large)
      // body to the app layer just to read `.length`.
      this.prisma.$queryRaw<TreeNote[]>`
        SELECT id, name, "folderId", "updatedAt", octet_length(content)::int AS size
        FROM "Note"
        WHERE "userId" = ${userId}
      `,
    ]);

    return { folders, notes };
  }
}
