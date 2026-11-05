import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { ReviewMode, ReviewType } from '@brainstormer/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import type { UpdateProfileDto, UpdateReviewSettingsDto } from './users.dto.js';

export interface CurrentUser {
  id: string;
  email: string;
  name: string | null;
  avatarUrl: string | null;
  onboarded: boolean;
  reviewSettings: { mode: ReviewMode; intervalSec: number; types: ReviewType[] };
}

const SELECT = {
  id: true,
  email: true,
  name: true,
  avatarFileId: true,
  onboardedAt: true,
  reviewMode: true,
  reviewIntervalSec: true,
  reviewTypes: true,
} as const;

type UserRow = {
  id: string;
  email: string;
  name: string | null;
  avatarFileId: string | null;
  onboardedAt: Date | null;
  reviewMode: ReviewMode;
  reviewIntervalSec: number;
  reviewTypes: ReviewType[];
};

function toCurrentUser(row: UserRow): CurrentUser {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    avatarUrl: row.avatarFileId ? `/api/files/${row.avatarFileId}` : null,
    onboarded: row.onboardedAt !== null,
    reviewSettings: {
      mode: row.reviewMode,
      intervalSec: row.reviewIntervalSec,
      types: row.reviewTypes,
    },
  };
}

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Loads the signed-in user's profile and settings.
   * @param userId The signed-in user.
   * @returns The profile shape the web app consumes.
   */
  async findCurrent(userId: string): Promise<CurrentUser> {
    const row = await this.prisma.user.findUnique({ where: { id: userId }, select: SELECT });
    if (!row) throw new NotFoundException('Not found');
    return toCurrentUser(row);
  }

  /**
   * Updates the name, avatar or onboarding state.
   * @param userId The signed-in user.
   * @param changes Fields to change; an avatar of null removes it.
   * @returns The updated profile.
   */
  async updateProfile(userId: string, changes: UpdateProfileDto): Promise<CurrentUser> {
    if (changes.avatarFileId) {
      const owned = await this.prisma.file.findFirst({
        where: { id: changes.avatarFileId, userId },
        select: { id: true },
      });
      if (!owned) throw new BadRequestException('That image does not exist');
    }

    if (changes.onboard && changes.name === undefined) {
      const existing = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { name: true },
      });
      if (!existing?.name) throw new BadRequestException('Enter your name to finish setting up');
    }

    const row = await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(changes.name === undefined ? {} : { name: changes.name }),
        ...(changes.avatarFileId === undefined ? {} : { avatarFileId: changes.avatarFileId }),
        ...(changes.onboard ? { onboardedAt: new Date() } : {}),
      },
      select: SELECT,
    });

    return toCurrentUser(row);
  }

  /**
   * Replaces the user's global review settings.
   * @param userId The signed-in user.
   * @param settings Mode, interval and enabled review types.
   * @returns The updated profile.
   */
  async updateReviewSettings(
    userId: string,
    settings: UpdateReviewSettingsDto,
  ): Promise<CurrentUser> {
    const row = await this.prisma.user.update({
      where: { id: userId },
      data: {
        reviewMode: settings.mode,
        reviewIntervalSec: settings.intervalSec,
        reviewTypes: settings.types,
      },
      select: SELECT,
    });
    return toCurrentUser(row);
  }
}
