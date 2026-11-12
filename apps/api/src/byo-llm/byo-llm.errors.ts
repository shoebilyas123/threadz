import { HttpException, HttpStatus } from '@nestjs/common';

export class ByoNotConfiguredException extends HttpException {
  constructor() {
    super('BYO LLM is not configured on this server', HttpStatus.SERVICE_UNAVAILABLE);
  }
}

export class ByoDisabledException extends HttpException {
  constructor() {
    super('BYO LLM is currently disabled', HttpStatus.FORBIDDEN);
  }
}

export class ByoUnavailableException extends HttpException {
  constructor(message = 'The BYO provider call failed, please check your configuration') {
    super(message, HttpStatus.SERVICE_UNAVAILABLE);
  }
}
