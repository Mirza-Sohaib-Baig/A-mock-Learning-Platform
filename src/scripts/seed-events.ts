import 'reflect-metadata';
import AppDataSource from '../../data-source';
import { Repository } from 'typeorm';
import {
  Event,
  EventStatus,
  EventType,
  EventVisibility,
  HostRole,
  EventFormat,
} from '../modules/events/entities/event.entity';

async function main(): Promise<void> {
  await AppDataSource.initialize();
  const repo: Repository<Event> = AppDataSource.getRepository(Event);

  const now = new Date();

  const makeDate = (offsetHours: number) =>
    new Date(now.getTime() + offsetHours * 60 * 60 * 1000);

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
      status: EventStatus.SCHEDULED,
      format: EventFormat.ONLINE,
      imageUrl: 'https://cdn.example.com/events/public-speaking.jpg',
      stripePriceId: 'price_1SQssLLv5NejGO8GwjMIrVyv',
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
      status: EventStatus.SCHEDULED,
      format: EventFormat.HYBRID,
      imageUrl: 'https://cdn.example.com/events/career-coaching.jpg',
      stripePriceId: 'price_1SQssLLv5NejGO8GwjMIrVyv',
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
      format: EventFormat.ONLINE,
      imageUrl: 'https://cdn.example.com/events/resume-review.jpg',
      stripePriceId: 'price_1SQssLLv5NejGO8GwjMIrVyv',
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
      format: EventFormat.ONLINE,
      imageUrl: 'https://cdn.example.com/events/data-science-intro.jpg',
      stripePriceId: 'price_1SQssLLv5NejGO8GwjMIrVyv',
    },
    {
      title: 'In-Person Workshop: Networking Fundamentals',
      description:
        'Learn effective networking strategies in a hands-on environment.',
      type: EventType.GROUP_COACHING,
      hostName: 'David Martinez',
      hostRole: HostRole.INSTRUCTOR,
      meetingLink: null, // No meeting link for in-person events
      startTime: makeDate(120), // in 5 days
      endTime: makeDate(122),
      capacity: 50,
      priceCents: 5000,
      currency: 'USD',
      registrationRequired: true,
      visibility: EventVisibility.PUBLIC,
      status: EventStatus.SCHEDULED,
      format: EventFormat.IN_PERSON,
      imageUrl: 'https://cdn.example.com/events/networking-workshop.jpg',
      stripePriceId: 'price_1SQssLLv5NejGO8GwjMIrVyv',
    },
    {
      title: 'Executive Leadership Masterclass',
      description:
        'Deep dive into high-impact leadership strategies with industry experts.',
      type: EventType.GROUP_COACHING,
      hostName: 'Alicia Grant',
      hostRole: HostRole.COMPANY_ADMIN,
      meetingLink: 'https://meet.example.com/leadership-masterclass',
      startTime: makeDate(1440), // in ~60 days
      endTime: makeDate(1442),
      capacity: 80,
      priceCents: 10900,
      currency: 'USD',
      registrationRequired: true,
      visibility: EventVisibility.ORG,
      status: EventStatus.PUBLISHED,
      format: EventFormat.HYBRID,
      imageUrl: 'https://cdn.example.com/events/leadership-masterclass.jpg',
      stripePriceId: 'price_1SQssLLv5NejGO8GwjMIrVyv',
    },
    {
      title: 'AI in Education Bootcamp',
      description:
        'Hands-on sessions exploring AI tools and best practices for modern classrooms.',
      type: EventType.WEBINAR,
      hostName: 'Keisha Patel',
      hostRole: HostRole.INSTRUCTOR,
      meetingLink: 'https://meet.example.com/ai-education',
      startTime: makeDate(1512), // in ~63 days
      endTime: makeDate(1514),
      capacity: 250,
      priceCents: 6500,
      currency: 'USD',
      registrationRequired: true,
      visibility: EventVisibility.PUBLIC,
      status: EventStatus.PUBLISHED,
      format: EventFormat.ONLINE,
      imageUrl: 'https://cdn.example.com/events/ai-education-bootcamp.jpg',
      stripePriceId: 'price_1SQssLLv5NejGO8GwjMIrVyv',
    },
    {
      title: 'Wellness Retreat for Team Leaders',
      description:
        'Recharge and learn resilience practices to support your teams effectively.',
      type: EventType.COACH,
      hostName: 'Luis Hernandez',
      hostRole: HostRole.INSTRUCTOR,
      meetingLink: null,
      startTime: makeDate(1584), // in ~66 days
      endTime: makeDate(1588),
      capacity: 20,
      priceCents: 14900,
      currency: 'USD',
      registrationRequired: true,
      visibility: EventVisibility.PRIVATE,
      status: EventStatus.PUBLISHED,
      format: EventFormat.IN_PERSON,
      imageUrl: 'https://cdn.example.com/events/wellness-retreat.jpg',
      stripePriceId: 'price_1SQssLLv5NejGO8GwjMIrVyv',
    },
    {
      title: 'Global HR Summit 2025',
      description:
        'Explore emerging HR strategies, analytics, and people operations trends with global leaders.',
      type: EventType.WEBINAR,
      hostName: 'Nina Alvarez',
      hostRole: HostRole.COMPANY_ADMIN,
      meetingLink: 'https://meet.example.com/hr-summit',
      startTime: makeDate(1656), // in ~69 days
      endTime: makeDate(1658),
      capacity: 400,
      priceCents: 8900,
      currency: 'USD',
      registrationRequired: true,
      visibility: EventVisibility.PUBLIC,
      status: EventStatus.PUBLISHED,
      format: EventFormat.ONLINE,
      imageUrl: 'https://cdn.example.com/events/hr-summit.jpg',
      stripePriceId: 'price_1SQssLLv5NejGO8GwjMIrVyv',
    },
    {
      title: 'Design Thinking Innovation Lab',
      description:
        'Hands-on onsite workshop guiding teams through ideation, prototyping, and user testing.',
      type: EventType.GROUP_COACHING,
      hostName: 'Marco Tanaka',
      hostRole: HostRole.INSTRUCTOR,
      meetingLink: null,
      startTime: makeDate(1728), // in ~72 days
      endTime: makeDate(1732),
      capacity: 60,
      priceCents: 12900,
      currency: 'USD',
      registrationRequired: true,
      visibility: EventVisibility.ORG,
      status: EventStatus.PUBLISHED,
      format: EventFormat.IN_PERSON,
      imageUrl: 'https://cdn.example.com/events/design-thinking-lab.jpg',
      stripePriceId: 'price_1SQssLLv5NejGO8GwjMIrVyv',
    },
  ];

  // Upsert based on title + startTime to avoid duplicates if re-run
  for (const s of samples) {
    const existing = await repo.findOne({
      where: { title: s.title as string, startTime: s.startTime as Date },
    });
    if (existing) {
      // Update existing event with any new fields (like format)
      Object.assign(existing, s);
      await repo.save(existing);
      continue;
    }
    const created = repo.create(s as Event);
    await repo.save(created);
  }

  console.log('✅ Seeded sample events');
  await AppDataSource.destroy();
}

main().catch(async (err) => {
  console.error('❌ Failed to seed events:', err);
  try {
    await AppDataSource.destroy();
  } catch {}
  process.exit(1);
});
