import prisma from '../src/lib/prisma';
import bcrypt from 'bcrypt';

async function main() {
  // Create test user
  const hashedPassword = await bcrypt.hash('password123', 12);

  const user = await prisma.user.upsert({
    where: { email: 'test@example.com' },
    update: {},
    create: {
      name: 'Test User',
      email: 'test@example.com',
      password: hashedPassword,
    },
  });

  // Create a project
  const project = await prisma.project.upsert({
    where: { id: 'test-project-1' },
    update: {},
    create: {
      id: 'test-project-1',
      name: 'Sample Project',
      description: 'A sample project for testing',
      owner_id: user.id,
    },
  });

  // Create sample tasks
  await prisma.task.upsert({
    where: { id: 'task-1' },
    update: {},
    create: {
      id: 'task-1',
      title: 'Design homepage mockup',
      description: 'Create wireframes and mockups for the main homepage',
      status: 'TODO',
      priority: 'HIGH',
      project_id: project.id,
      assignee_id: user.id,
      due_date: new Date('2026-05-01'),
    },
  });

  await prisma.task.upsert({
    where: { id: 'task-2' },
    update: {},
    create: {
      id: 'task-2',
      title: 'Implement user authentication',
      description: 'Set up login and registration system',
      status: 'IN_PROGRESS',
      priority: 'HIGH',
      project_id: project.id,
      assignee_id: user.id,
      due_date: new Date('2026-04-20'),
    },
  });

  await prisma.task.upsert({
    where: { id: 'task-3' },
    update: {},
    create: {
      id: 'task-3',
      title: 'Write API documentation',
      description: 'Document all API endpoints and their usage',
      status: 'DONE',
      priority: 'MEDIUM',
      project_id: project.id,
      assignee_id: user.id,
      due_date: new Date('2026-04-15'),
    },
  });

  console.log('Seed data created successfully');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });