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
import { CreateUserDto } from 'src/modules/users/dto/create-user.dto';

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

    @Public()
    @Post('student-signup')
    async studentSignup(@Body() signupDto: CreateUserDto) {
        return this.authService.studentSignup(signupDto);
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
        try {
            console.log('Whoami endpoint called - User data:', {
                userId: req.user?.userId,
                email: req.user?.email,
                roles: req.user?.roles,
                timestamp: new Date().toISOString()
            });
            
            if (!req.user) {
                throw new UnauthorizedException('No user data found in request');
            }
            
            // Load user with organization information
            const userWithOrgs = await this.authService.getUserWithOrganizations(req.user.userId);
            
            return {
                ...userWithOrgs,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            console.error('Whoami endpoint error:', {
                error: error.message,
                stack: error.stack,
                timestamp: new Date().toISOString()
            });
            throw error;
        }
    }

    @UseGuards(JwtAuthGuard)
    @Get('/debug/token')
    async debugToken(@Req() req: any) {
        try {
            const token = req.headers.authorization?.replace('Bearer ', '');
            if (!token) {
                throw new UnauthorizedException('No token provided');
            }

            // Decode token without verification to get payload
            const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString());
            const currentTime = Math.floor(Date.now() / 1000);
            
            return {
                tokenInfo: {
                    issuedAt: new Date(payload.iat * 1000).toISOString(),
                    expiresAt: new Date(payload.exp * 1000).toISOString(),
                    currentTime: new Date(currentTime * 1000).toISOString(),
                    isExpired: payload.exp < currentTime,
                    timeUntilExpiry: payload.exp - currentTime,
                    userId: payload.sub || payload.userId,
                    email: payload.email,
                    roles: payload.roles
                },
                userData: req.user,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            console.error('Token debug error:', error);
            throw new UnauthorizedException('Invalid token or debug error');
        }
    }
}