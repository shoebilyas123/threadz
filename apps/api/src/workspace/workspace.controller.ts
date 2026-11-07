import { Controller, Get } from '@nestjs/common';
import { CurrentUserId } from '../auth/auth.decorators.js';
import { PrismaService } from '../prisma/prisma.service.js';

export interface TreeFolder {
  id: string;
  name: string;
  parentId: string | null;
}

export interface TreeNote {
  id: string;
  name: string;
  folderId: string | null;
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
        select: { id: true, name: true, parentId: true },
      }),
      this.prisma.note.findMany({
        where: { userId },
        select: { id: true, name: true, folderId: true },
      }),
    ]);

    return { folders, notes };
  }
}
