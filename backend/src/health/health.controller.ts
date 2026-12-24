import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  @Get()
  @ApiOperation({ summary: 'Service health check for Docker and cloud probes' })
  check() {
    return {
      status: 'ok',
      service: 'ayurvaani-backend',
      timestamp: new Date().toISOString(),
    };
  }
}
