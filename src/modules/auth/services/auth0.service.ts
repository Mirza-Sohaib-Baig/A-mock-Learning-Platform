import { Injectable } from '@nestjs/common';
import { ManagementClient } from 'auth0';
import { UsersService } from '../../users/services/users.service';
import { User } from '../../users/entities/user.entity';

@Injectable()
export class Auth0Service {
  private management: ManagementClient;

  constructor(private readonly usersService: UsersService) {
    this.management = new ManagementClient({
      domain: process.env.AUTH0_DOMAIN,
      clientId: process.env.AUTH0_CLIENT_ID,
      clientSecret: process.env.AUTH0_CLIENT_SECRET,
      scope: 'read:users update:users',
    });
  }

  async syncAuth0User(auth0UserId: string): Promise<User> {
    const auth0User = await this.management.getUser({ id: auth0UserId });
    
    let user = await this.usersService.findByAuth0Id(auth0UserId);
    
    if (!user) {
      // Create new user if not exists
      user = await this.usersService.create({
        auth0UserId,
        email: auth0User.email,
        username: auth0User.username || auth0User.email.split('@')[0],
        firstName: auth0User.given_name,
        lastName: auth0User.family_name,
        imageUrl: auth0User.picture,
      });
    } else {
      // Update existing user
      user = await this.usersService.update(user.userId, {
        email: auth0User.email,
        username: auth0User.username || auth0User.email.split('@')[0],
        firstName: auth0User.given_name,
        lastName: auth0User.family_name,
        imageUrl: auth0User.picture,
      });
    }
    
    return user;
  }

  async updateAuth0User(userId: string): Promise<void> {
    const user = await this.usersService.findOne(userId);
    
    if (!user.auth0UserId) return;
    
    await this.management.updateUser(
      { id: user.auth0UserId },
      {
        email: user.email,
        username: user.username,
        given_name: user.firstName,
        family_name: user.lastName,
        picture: user.imageUrl,
      }
    );
  }
}