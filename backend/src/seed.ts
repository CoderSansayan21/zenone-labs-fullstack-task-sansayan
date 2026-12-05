import { PrismaClient, Role, TaskStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { PASSWORD_SALT_ROUNDS } from './auth/auth.service.js';

const prisma = new PrismaClient();

function relativeDate(days: number): Date {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + days);
  return date;
}

async function seed(): Promise<void> {
  if (process.env.SEED_DEMO_DATA !== 'true') {
    console.log('Seeding skipped');
    return;
  }

  const adminPasswordHash = await bcrypt.hash('Admin@12345', PASSWORD_SALT_ROUNDS);
  const demoPasswordHash = await bcrypt.hash('Demo@12345', PASSWORD_SALT_ROUNDS);
  await prisma.user.upsert({
    where: { email: 'admin@taskflow.dev' },
    update: {},
    create: { name: 'Admin', email: 'admin@taskflow.dev', passwordHash: adminPasswordHash, role: Role.ADMIN },
  });
  const demo = await prisma.user.upsert({
    where: { email: 'demo@taskflow.dev' },
    update: {},
    create: { name: 'Demo User', email: 'demo@taskflow.dev', passwordHash: demoPasswordHash, role: Role.USER },
  });

  if (await prisma.task.count({ where: { userId: demo.id } }) === 0) {
    await prisma.task.createMany({
      data: [
        { userId: demo.id, title: 'Review project brief', status: TaskStatus.COMPLETED, dueDate: relativeDate(-10) },
        { userId: demo.id, title: 'Set up development environment', status: TaskStatus.COMPLETED, dueDate: relativeDate(-7) },
        { userId: demo.id, title: 'Design task dashboard', status: TaskStatus.IN_PROGRESS, dueDate: relativeDate(-2) },
        { userId: demo.id, title: 'Implement task API', status: TaskStatus.IN_PROGRESS, dueDate: relativeDate(1) },
        { userId: demo.id, title: 'Write API tests', status: TaskStatus.TODO, dueDate: relativeDate(4) },
        { userId: demo.id, title: 'Prepare demo notes', status: TaskStatus.TODO, dueDate: relativeDate(8) },
        { userId: demo.id, title: 'Organize backlog', status: TaskStatus.TODO, dueDate: null },
        { userId: demo.id, title: 'Document the release process', status: TaskStatus.TODO, dueDate: relativeDate(14), description: 'Write a thorough release guide covering environment configuration, database deployment, smoke testing, rollback steps, and ownership handoffs for the team.' },
      ],
    });
  }
}

try {
  await seed();
  process.exitCode = 0;
} catch (error) {
  console.error('Seeding failed', error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
