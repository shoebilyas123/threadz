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

export class InvalidPaymentSignatureException extends HttpException {
  constructor() {
    super('Payment signature verification failed', HttpStatus.BAD_REQUEST);
  }
}

export class UnknownSubscriptionException extends HttpException {
  constructor() {
    super('No matching subscription found for this payment', HttpStatus.NOT_FOUND);
  }
}

export class CurrencyNotSupportedException extends HttpException {
  constructor() {
    super('International payments are coming soon', HttpStatus.NOT_IMPLEMENTED);
  }
}
