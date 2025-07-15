import { Injectable, Logger } from '@nestjs/common';
import { UsersService } from './users.service';
import { User } from '../entities/user.entity';
import Stripe from 'stripe';

@Injectable()
export class StripeService {
  private readonly stripe: Stripe;
  private readonly logger = new Logger(StripeService.name);

  constructor(private readonly usersService: UsersService) {
    this.stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: '2023-10-16',
    });
  }

  async handleWebhookEvent(event: Stripe.Event) {
    const userId = event.metadata?.userId;
    const timestamp = Math.floor(Date.now() / 1000);

    if (!userId) {
      this.logger.warn('Event missing userId metadata', event.id);
      return;
    }

    try {
      const user = await this.usersService.findOne(userId);

      // Update subscription information
      switch (event.type) {
        case 'customer.subscription.updated':
        case 'customer.subscription.created':
          const subscription = event.data.object as Stripe.Subscription;
          user.stripeSubId = subscription.id;
          user.stripeSubExpirationDate = new Date(subscription.current_period_end * 1000);
          user.subscriptionIds = [subscription.id];
          user.subscriptionProductNames = subscription.items.data.map(
            item => item.price.product as string
          );
          break;

        case 'customer.subscription.deleted':
          user.stripeSubId = null;
          user.stripeSubExpirationDate = null;
          user.subscriptionIds = [];
          user.subscriptionProductNames = [];
          break;
      }

      // Update webhook timestamp
      user.subscriptionLastWebhookTimestamp = timestamp;

      await this.usersService.update(user.userId, user);
    } catch (error) {
      this.logger.error(`Error processing Stripe event ${event.id} for user ${userId}`, error.stack);
    }
  }

  async createStripeCustomer(user: User): Promise<string> {
    const customer = await this.stripe.customers.create({
      email: user.email,
      name: `${user.firstName} ${user.lastName}`,
      metadata: { userId: user.userId },
    });

    user.stripeCustomerId = customer.id;
    await this.usersService.update(user.userId, user);
    
    return customer.id;
  }
}