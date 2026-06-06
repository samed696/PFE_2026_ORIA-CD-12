import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Request,
  UseGuards,
} from '@nestjs/common';
import { EnterpriseService } from './enterprise.service';
import { Public } from '../common/decorators/public.decorator';
import { JwtAuthGuard } from '../auth/jwt/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@Controller('enterprise')
@UseGuards(JwtAuthGuard, RolesGuard)
export class EnterpriseController {
  constructor(private readonly enterpriseService: EnterpriseService) {}

  @Public()
  @Post('register')
  register(
    @Body()
    body: {
      email: string;
      password: string;
      name: string;
      description?: string;
      sector?: string;
      location?: string;
      website?: string;
      contactEmail?: string;
      contactPhone?: string;
    },
  ) {
    return this.enterpriseService.register(body);
  }

  @Roles('ENTERPRISE')
  @Get('profile')
  getProfile(@Request() req) {
    return this.enterpriseService.getProfile(req.user.userId);
  }

  @Roles('ENTERPRISE')
  @Put('profile')
  updateProfile(@Request() req, @Body() body: any) {
    return this.enterpriseService.updateProfile(req.user.userId, body);
  }

  @Roles('ENTERPRISE')
  @Get('offers')
  getJobOffers(@Request() req) {
    return this.enterpriseService.getJobOffers(req.user.userId);
  }

  @Roles('ENTERPRISE')
  @Get('offers/:id')
  getJobOfferById(@Request() req, @Param('id') id: string) {
    return this.enterpriseService.getJobOfferById(req.user.userId, +id);
  }

  @Roles('ENTERPRISE')
  @Post('offers')
  createJobOffer(@Request() req, @Body() body: any) {
    return this.enterpriseService.createJobOffer(req.user.userId, body);
  }

  @Roles('ENTERPRISE')
  @Put('offers/:id')
  updateJobOffer(@Request() req, @Param('id') id: string, @Body() body: any) {
    return this.enterpriseService.updateJobOffer(req.user.userId, +id, body);
  }

  @Roles('ENTERPRISE')
  @Delete('offers/:id')
  deleteJobOffer(@Request() req, @Param('id') id: string) {
    return this.enterpriseService.deleteJobOffer(req.user.userId, +id);
  }

  @Roles('ENTERPRISE')
  @Get('offers/:id/compatible-students')
  getCompatibleStudents(@Request() req, @Param('id') id: string) {
    return this.enterpriseService.getCompatibleStudents(req.user.userId, +id);
  }

  @Roles('ENTERPRISE')
  @Get('statistics')
  getStudentStatistics(@Request() req) {
    return this.enterpriseService.getStudentStatistics(req.user.userId);
  }
}
