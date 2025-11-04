import 'reflect-metadata';
import AppDataSource from '../../data-source';
import { Repository } from 'typeorm';
import { Event, EventStatus, EventType, EventVisibility, HostRole } from '../modules/events/entities/event.entity';

async function main(): Promise<void> {
  await AppDataSource.initialize();
  const repo: Repository<Event> = AppDataSource.getRepository(Event);

  const now = new Date();

  const makeDate = (offsetHours: number) => new Date(now.getTime() + offsetHours * 60 * 60 * 1000);

  const samples: Partial<Event>[] = [
    {
      title: 'Webinar: Mastering Public Speaking',
      description: 'Gain confidence and skills for effective presentations.',
      type: EventType.WEBINAR,
      hostName: 'Sarah Johnson',
      hostRole: HostRole.INSTRUCTOR,
      meetingLink: 'https://meet.example.com/public-speaking',
      startTime: makeDate(48), // in 2 days
      endTime: makeDate(49),
      capacity: 200,
      priceCents: 4500,
      currency: 'USD',
      registrationRequired: true,
      visibility: EventVisibility.PUBLIC,
      status: EventStatus.PUBLISHED,
    },
    {
      title: 'Group Coaching: Career Acceleration',
      description: 'Interactive group coaching focused on career strategy.',
      type: EventType.GROUP_COACHING,
      hostName: 'Michael Chen',
      hostRole: HostRole.COMPANY_ADMIN,
      meetingLink: 'https://meet.example.com/career-coaching',
      startTime: makeDate(72), // in 3 days
      endTime: makeDate(74),
      capacity: 25,
      priceCents: 2500,
      currency: 'USD',
      registrationRequired: true,
      visibility: EventVisibility.ORG,
      status: EventStatus.PUBLISHED,
    },
    {
      title: 'Coaching: One-on-One Resume Review',
      description: 'Personalized session to improve your resume.',
      type: EventType.COACH,
      hostName: 'Alex Rivera',
      hostRole: HostRole.INSTRUCTOR,
      meetingLink: 'https://meet.example.com/resume-review',
      startTime: makeDate(-72), // 3 days ago
      endTime: makeDate(-71),
      capacity: 1,
      priceCents: 0,
      currency: 'USD',
      registrationRequired: true,
      visibility: EventVisibility.PRIVATE,
      status: EventStatus.COMPLETED,
    },
    {
      title: 'Webinar: Intro to Data Science',
      description: 'Foundational topics in data science.',
      type: EventType.WEBINAR,
      hostName: 'Priya Singh',
      hostRole: HostRole.INSTRUCTOR,
      meetingLink: 'https://meet.example.com/data-science',
      startTime: makeDate(-24), // 1 day ago
      endTime: makeDate(-23),
      capacity: 300,
      priceCents: 2500,
      currency: 'USD',
      registrationRequired: true,
      visibility: EventVisibility.PUBLIC,
      status: EventStatus.COMPLETED,
    },
  ];

  // Upsert based on title + startTime to avoid duplicates if re-run
  for (const s of samples) {
    const existing = await repo.findOne({ where: { title: s.title as string, startTime: s.startTime as Date } });
    if (existing) continue;
    const created = repo.create(s as Event);
    await repo.save(created);
  }

  console.log('✅ Seeded sample events');
  await AppDataSource.destroy();
}

main().catch(async (err) => {
  console.error('❌ Failed to seed events:', err);
  try { await AppDataSource.destroy(); } catch {}
  process.exit(1);
});


