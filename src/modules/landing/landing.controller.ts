import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  BadRequestException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { EmailService } from '../users/services/email.service';
import { LandingContactFormDto } from './dto/contact-form.dto';

@ApiTags('Landing Page')
@Controller('landing')
export class LandingController {
  constructor(private readonly emailService: EmailService) {}

  @Post('contact')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Submit landing page contact form',
    description:
      'Public endpoint. Submits the "Let\'s Start A Conversation" form and sends the details to the configured recipient (hammad.ahmed@shispare.com). No authentication required.',
  })
  @ApiResponse({ status: 200, description: 'Contact form submitted successfully' })
  @ApiResponse({ status: 400, description: 'Invalid input or privacy policy not accepted' })
  async submitContact(@Body() dto: LandingContactFormDto) {
    const sent = await this.emailService.sendLandingContactForm({
      fullName: dto.fullName.trim(),
      email: dto.email.trim(),
      phone: dto.phone?.trim(),
      message: (dto.message ?? '').trim(),
    });
    if (!sent) {
      throw new BadRequestException(
        'We could not send your message at this time. Please try again later.',
      );
    }
    return {
      success: true,
      message: 'Thank you for your message. We will get back to you soon.',
    };
  }
}
