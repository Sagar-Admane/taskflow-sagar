import { describe, it, expect, beforeAll, afterAll } from 'bun:test';
import prisma from '../src/lib/prisma';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { app } from '../index';

describe('Auth API', () => {
  let testUser: any;

  beforeAll(async () => {
    // Create a test user
    const hashedPassword = await bcrypt.hash('testpass123', 12);
    testUser = await prisma.user.create({
      data: {
        name: 'Test User',
        email: 'testauth@example.com',
        password: hashedPassword,
      },
    });
  });

  afterAll(async () => {
    // Clean up
    await prisma.user.deleteMany({
      where: { email: 'testauth@example.com' },
    });
    await prisma.$disconnect();
  });

  it('should register a new user', async () => {
    const response = await request(app)
      .post('/auth/register')
      .send({
        name: 'New User',
        email: 'newuser@example.com',
        password: 'password123',
      });

    expect(response.status).toBe(201);
    expect(response.body).toHaveProperty('token');
    expect(response.body.user).toHaveProperty('id');
    expect(response.body.user.email).toBe('newuser@example.com');

    // Clean up the created user
    if (response.body.user?.id) {
      await prisma.user.delete({ where: { id: response.body.user.id } });
    }
  });

  it('should login with correct credentials', async () => {
    const response = await request(app)
      .post('/auth/login')
      .send({
        email: 'testauth@example.com',
        password: 'testpass123',
      });

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('token');
    expect(response.body.user.email).toBe('testauth@example.com');
  });

  it('should reject login with wrong password', async () => {
    const response = await request(app)
      .post('/auth/login')
      .send({
        email: 'testauth@example.com',
        password: 'wrongpassword',
      });

    expect(response.status).toBe(401);
    expect(response.body.error).toBe('unauthorized');
  });

  it('should reject registration with existing email', async () => {
    const response = await request(app)
      .post('/auth/register')
      .send({
        name: 'Another User',
        email: 'testauth@example.com',
        password: 'password123',
      });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('validation failed');
    expect(response.body.fields.email).toBe('already exists');
  });
});