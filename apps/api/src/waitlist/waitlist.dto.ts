import { z } from 'zod';
import { emailField } from '../auth/auth.dto.js';

export const joinWaitlistSchema = z.object({ email: emailField });

export type JoinWaitlistDto = z.infer<typeof joinWaitlistSchema>;
