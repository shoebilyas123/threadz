import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { MailModule } from '../mail/mail.module.js';
import { ContactController } from './contact.controller.js';
import { ContactService } from './contact.service.js';

@Module({
  imports: [AuthModule, MailModule],
  controllers: [ContactController],
  providers: [ContactService],
})
export class ContactModule {}
