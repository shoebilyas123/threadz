import { REVIEW_ERROR_CODES } from '@brainstormer/shared';
import { HttpException, HttpStatus } from '@nestjs/common';

export class ReviewUnavailableException extends HttpException {
  constructor(message = 'The review service is temporarily unavailable, please try again') {
    super({ message, code: REVIEW_ERROR_CODES.UNAVAILABLE }, HttpStatus.SERVICE_UNAVAILABLE);
  }
}

export class ReviewNotConfiguredException extends HttpException {
  constructor() {
    super(
      {
        message: 'Built-in reviews are not configured on this server',
        code: REVIEW_ERROR_CODES.NOT_CONFIGURED,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}
