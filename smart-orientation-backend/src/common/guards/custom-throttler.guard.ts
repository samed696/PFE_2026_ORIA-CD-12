import { Injectable, ExecutionContext } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

@Injectable()
export class CustomThrottlerGuard extends ThrottlerGuard {
  protected async shouldSkip(context: ExecutionContext): Promise<boolean> {
    const { req } = this.getRequestResponse(context);
    const ip: string = req.ip || req.connection?.remoteAddress || '';
    const localhostIps = ['::1', '::ffff:127.0.0.1', '127.0.0.1', 'localhost'];
    if (localhostIps.includes(ip)) {
      return true;
    }
    return super.shouldSkip(context);
  }
}
