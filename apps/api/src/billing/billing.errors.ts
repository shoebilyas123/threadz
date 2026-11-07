import { HttpException, HttpStatus } from '@nestjs/common';

export class BillingNotConfiguredException extends HttpException {
  constructor() {
    super('Billing is not configured on this server', HttpStatus.SERVICE_UNAVAILABLE);
  }
}

export class BillingUnavailableException extends HttpException {
  constructor(message = 'Razorpay request failed, please try again') {
    super(message, HttpStatus.SERVICE_UNAVAILABLE);
  }
}
