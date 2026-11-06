import { HttpException, HttpStatus } from '@nestjs/common';

export class ReviewUnavailableException extends HttpException {
  constructor(message = 'The review service is temporarily unavailable, please try again') {
    super(message, HttpStatus.SERVICE_UNAVAILABLE);
  }
}

export class ReviewNotConfiguredException extends HttpException {
  constructor() {
    super('Built-in reviews are not configured on this server', HttpStatus.SERVICE_UNAVAILABLE);
  }
}
