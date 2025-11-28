import 'reflect-metadata';
import AppDataSource from '../../data-source';
import { Repository } from 'typeorm';
import { User } from '../modules/users/entities/user.entity';
import { Event } from '../modules/events/entities/event.entity';
import {
  EventRegistration,
  EventRegistrationStatus,
} from '../modules/events/entities/event-registration.entity';

async function main(): Promise<void> {
  const TEST_EMAIL = 'username@gmail.com';

  await AppDataSource.initialize();
  const userRepo: Repository<User> = AppDataSource.getRepository(User as any);
  const eventRepo: Repository<Event> = AppDataSource.getRepository(
    Event as any,
  );
  const regRepo: Repository<EventRegistration> = AppDataSource.getRepository(
    EventRegistration as any,
  );

  // Ensure user exists
  let user: User | null = await userRepo.findOne({
    where: { email: TEST_EMAIL } as any,
  });
  if (!user) {
    const createdUser = userRepo.create({
      email: TEST_EMAIL,
      username: 'username',
      firstName: 'Test',
      lastName: 'User',
      password: null as any,
      status: 1,
      customFields: {},
      config: {},
    } as any);
    user = await userRepo.save(createdUser as any);
  }

  // Pick one past event to mark as attended
  const pastEvent = await eventRepo
    .createQueryBuilder('e')
    .where('e.end_time < NOW()')
    .orderBy('e.end_time', 'DESC')
    .getOne();

  // Pick one upcoming event to mark as registered
  const upcomingEvent = await eventRepo
    .createQueryBuilder('e')
    .where('e.start_time > NOW()')
    .orderBy('e.start_time', 'ASC')
    .getOne();

  if (pastEvent) {
    const existing = await regRepo.findOne({
      where: { eventId: pastEvent.id, userId: (user as any).userId } as any,
    });
    if (!existing) {
      const reg = regRepo.create({
        eventId: pastEvent.id,
        userId: (user as any).userId,
        status: EventRegistrationStatus.ATTENDED,
        attendedAt: new Date(),
      });
      await regRepo.save(reg);
    } else {
      existing.status = EventRegistrationStatus.ATTENDED;
      existing.attendedAt = new Date();
      await regRepo.save(existing);
    }
  }

  if (upcomingEvent) {
    const existing = await regRepo.findOne({
      where: { eventId: upcomingEvent.id, userId: (user as any).userId } as any,
    });
    if (!existing) {
      const reg = regRepo.create({
        eventId: upcomingEvent.id,
        userId: (user as any).userId,
        status: EventRegistrationStatus.REGISTERED,
      });
      await regRepo.save(reg);
    }
  }

  console.log('✅ Seeded event registrations for', TEST_EMAIL);
  await AppDataSource.destroy();
}

main().catch(async (err) => {
  console.error('❌ Failed to seed event registrations:', err);
  try {
    await AppDataSource.destroy();
  } catch {}
  process.exit(1);
});
