import type { Prisma } from '../src/generated/prisma/client.js';

const demoUser = {
  id: 'd3100000-0000-4000-8000-000000000001',
  email: 'demo@example.invalid',
  timezone: 'America/Sao_Paulo',
} as const;

const rideTitles = [
  'Morning park loop',
  'Riverside recovery ride',
  'Weekend endurance ride',
  'Neighborhood spin',
  'Hill training',
  'Coffee shop ride',
  'Evening city loop',
  'Flat route practice',
  'Sunday long ride',
  'Easy recovery spin',
] as const;

const demoRides: Prisma.RideCreateManyInput[] = rideTitles.map(
  (title, index) => ({
    id: `d3200000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
    userId: demoUser.id,
    source: 'MANUAL',
    title,
    startedAt: new Date(Date.UTC(2026, 10, index + 1, 10)),
    distanceMeters: (index + 1) * 5000,
    elapsedSeconds: index === 1 ? null : (index + 1) * 1200,
    elevationGainMeters:
      index === 1 ? null : index === 7 ? 0 : (index + 1) * 25,
    notes: 'Fictional ride created by the development seed.',
  }),
);

export { demoRides, demoUser };
