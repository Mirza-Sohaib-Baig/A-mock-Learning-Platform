import {
    Controller,
    Post,
    Body,
    UnauthorizedException,
    Logger,
    Get,
    Req,
    UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { AuthService } from '../services/auth.service';
import { LoginDto } from '../dto/login.dto';
import { Public } from '../../../common/decorators/public.decorator';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { RolesGuard } from 'src/common/guards/roles.guard';

@Controller('auth')
export class AuthController {
    constructor(private readonly authService: AuthService) { }
    @Public()
    @Post('login')
    async login(@Body() loginDto: LoginDto) {
        const user = await this.authService.validateUser(loginDto.email, loginDto.password);
        if (!user) {
            throw new UnauthorizedException('Invalid credentials');
        }
        return this.authService.login(user);
    }

    // Redirect to Google for OAuth
    @Public()
    @Get('google')
    @UseGuards(AuthGuard('google'))
    async googleAuth() {
        // This route triggers Google OAuth redirect
    }

    // Callback route after Google login
    @Public()
    @Get('google/redirect')
    @UseGuards(AuthGuard('google'))
    async googleAuthRedirect(@Req() req) {
        // req.user will have data from Google profile
        const user = req.user;

        // Optionally save user in DB if not exists, etc.
        return this.authService.loginOAuthUser(user);
    }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Get('/whoami')
    async whoami(@Req() req: any) {
        console.log(req.user, 'req.user');
        return req.user;
    }
}