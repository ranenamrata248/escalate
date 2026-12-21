process.env.JWT_SECRET = 'escalate-test-secret-do-not-use-in-production';

const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const bcrypt = require('bcryptjs');

const app = require('../app');
const User = require('../models/User');
const Complaint = require('../models/Complaint');

let mongoServer;
let citizenToken;
let citizenId;
let officerToken;

const citizenDetails = {
  name: 'Test Citizen',
  email: 'citizen@test.com',
  password: 'TestPass123',
};

const complaintDetails = {
  title: 'Damaged road near my home',
  description: 'The road has several large potholes that need urgent repair.',
  category: 'Roads',
  location: 'Akurdi, Pune',
};

async function registerCitizen(details = citizenDetails) {
  return request(app)
    .post('/api/auth/register')
    .send(details);
}

async function loginUser(email, password) {
  return request(app)
    .post('/api/auth/login')
    .send({ email, password });
}

async function createComplaint(token = citizenToken, details = complaintDetails) {
  return request(app)
    .post('/api/complaints')
    .set('Authorization', `Bearer ${token}`)
    .send(details);
}

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri(), {
    runtimeAdapters: {
      os: require('os'),
    },
  });
}, 120000);

afterEach(async () => {
  await Complaint.deleteMany({});
  await User.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();

  if (mongoServer) {
    await mongoServer.stop();
  }
});

beforeEach(async () => {
  await registerCitizen();

  const citizenLogin = await loginUser(
    citizenDetails.email,
    citizenDetails.password
  );

  citizenToken = citizenLogin.body.token;
  citizenId = citizenLogin.body.user.id;

  const officer = await User.create({
    name: 'Test Officer',
    email: 'officer@test.com',
    password: 'OfficerPass123',
    role: 'OFFICER',
  });

  const officerLogin = await loginUser(
    officer.email,
    'OfficerPass123'
  );

  officerToken = officerLogin.body.token;
});

describe('Authentication API', () => {
  test('registers a new citizen successfully', async () => {
    const response = await registerCitizen({
      name: 'Another Citizen',
      email: 'another@test.com',
      password: 'AnotherPass123',
    });

    expect(response.statusCode).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.user.role).toBe('CITIZEN');
  });

  test('stores registered passwords as hashes and never returns them', async () => {
    const response = await registerCitizen({
      name: 'Hashed Citizen',
      email: 'hashed@test.com',
      password: 'HashedPass123',
    });

    const storedUser = await User.findById(response.body.user.id)
      .select('+password');

    expect(response.body.user.password).toBeUndefined();
    expect(storedUser.password).not.toBe('HashedPass123');
    await expect(
      bcrypt.compare('HashedPass123', storedUser.password)
    ).resolves.toBe(true);
  });

  test('does not allow public registration with an elevated role', async () => {
    const response = await registerCitizen({
      name: 'Admin Attempt',
      email: 'adminattempt@test.com',
      password: 'AdminPass123',
      role: 'ADMIN',
    });

    expect(response.statusCode).toBe(201);
    expect(response.body.user.role).toBe('CITIZEN');
  });

  test('rejects duplicate email registration', async () => {
    const response = await registerCitizen();

    expect(response.statusCode).toBe(409);
    expect(response.body.success).toBe(false);
  });

  test('rejects invalid registration data', async () => {
    const response = await registerCitizen({
      name: 'A',
      email: 'invalid-email',
      password: '123',
    });

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
  });

  test('logs in a citizen successfully', async () => {
    const response = await loginUser(
      citizenDetails.email,
      citizenDetails.password
    );

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.token).toBeDefined();
  });

  test('rejects an incorrect password', async () => {
    const response = await loginUser(
      citizenDetails.email,
      'WrongPassword123'
    );

    expect(response.statusCode).toBe(401);
  });

  test('rejects access to profile without a token', async () => {
    const response = await request(app).get('/api/auth/me');

    expect(response.statusCode).toBe(401);
  });

  test('rejects a protected request with an invalid token', async () => {
    const response = await request(app)
      .get('/api/complaints')
      .set('Authorization', 'Bearer invalid-token');

    expect(response.statusCode).toBe(401);
  });

  test('returns the authenticated user profile', async () => {
    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${citizenToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.user.email).toBe(citizenDetails.email);
    expect(response.body.user.role).toBe('CITIZEN');
  });
});

describe('Complaint API', () => {
  
  // Additional complaint validation and edge-case tests

  test('rejects complaint creation when required fields are missing', async () => {
    const response = await createComplaint(citizenToken, {
      title: 'Damaged road',
      description: 'Road needs repair urgently.',
    });

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
  });

  test('allows an officer to view all citizens complaints', async () => {
    const anotherCitizen = await User.create({
      name: 'Another Citizen',
      email: 'another@test.com',
      password: 'AnotherPass123',
    });

    await Complaint.create({
      ...complaintDetails,
      user: anotherCitizen._id,
    });

    const response = await request(app)
      .get('/api/complaints')
      .set('Authorization', `Bearer ${officerToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.count).toBe(1);
  });

  test('rejects an invalid complaint ID when viewing a complaint', async () => {
    const response = await request(app)
      .get('/api/complaints/invalid-id')
      .set('Authorization', `Bearer ${citizenToken}`);

    expect(response.statusCode).toBe(400);
  });

  test('returns 404 for a complaint that does not exist', async () => {
    const id = new mongoose.Types.ObjectId();

    const response = await request(app)
      .get(`/api/complaints/${id}`)
      .set('Authorization', `Bearer ${citizenToken}`);

    expect(response.statusCode).toBe(404);
  });

  test('rejects follow-up with an invalid complaint ID', async () => {
    const response = await request(app)
      .post('/api/complaints/invalid-id/follow-ups')
      .set('Authorization', `Bearer ${citizenToken}`)
      .send({ description: 'Issue still exists.' });

    expect(response.statusCode).toBe(400);
  });

  test('rejects follow-up with an invalid description', async () => {
    const complaint = await createComplaint();

    const response = await request(app)
      .post(`/api/complaints/${complaint.body.complaint._id}/follow-ups`)
      .set('Authorization', `Bearer ${citizenToken}`)
      .send({ description: 'Bad' });

    expect(response.statusCode).toBe(400);
  });

  test('prevents follow-up on a resolved complaint', async () => {
    const complaint = await Complaint.create({
      ...complaintDetails,
      user: citizenId,
      status: 'RESOLVED',
    });

    const response = await request(app)
      .post(`/api/complaints/${complaint._id}/follow-ups`)
      .set('Authorization', `Bearer ${citizenToken}`)
      .send({ description: 'The issue is still present.' });

    expect(response.statusCode).toBe(400);
  });

  test('rejects status update with an invalid complaint ID', async () => {
    const response = await request(app)
      .patch('/api/complaints/invalid-id/status')
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ status: 'RESOLVED' });

    expect(response.statusCode).toBe(400);
  });

  test('rejects an unsupported complaint status', async () => {
    const complaint = await createComplaint();

    const response = await request(app)
      .patch(`/api/complaints/${complaint.body.complaint._id}/status`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ status: 'OPEN' });

    expect(response.statusCode).toBe(400);
  });

  test('returns 404 when updating a nonexistent complaint', async () => {
    const id = new mongoose.Types.ObjectId();

    const response = await request(app)
      .patch(`/api/complaints/${id}/status`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ status: 'RESOLVED' });

    expect(response.statusCode).toBe(404);
  });

  test('prevents reopening a resolved complaint', async () => {
    const complaint = await Complaint.create({
      ...complaintDetails,
      user: citizenId,
      status: 'RESOLVED',
    });

    const response = await request(app)
      .patch(`/api/complaints/${complaint._id}/status`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ status: 'IN_PROGRESS' });

    expect(response.statusCode).toBe(400);
  });

  test('allows an officer to resolve a complaint', async () => {
    const complaint = await createComplaint();

    const response = await request(app)
      .patch(`/api/complaints/${complaint.body.complaint._id}/status`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ status: 'RESOLVED' });

    expect(response.statusCode).toBe(200);
    expect(response.body.complaint.status).toBe('RESOLVED');
    expect(response.body.complaint.resolvedAt).toBeDefined();
  });

  test('rejects escalation with an invalid complaint ID', async () => {
    const response = await request(app)
      .patch('/api/complaints/invalid-id/escalate')
      .set('Authorization', `Bearer ${officerToken}`);

    expect(response.statusCode).toBe(400);
  });

  test('returns 404 when escalating a nonexistent complaint', async () => {
    const id = new mongoose.Types.ObjectId();

    const response = await request(app)
      .patch(`/api/complaints/${id}/escalate`)
      .set('Authorization', `Bearer ${officerToken}`);

    expect(response.statusCode).toBe(404);
  });

  test('prevents escalation of resolved complaints', async () => {
    const complaint = await Complaint.create({
      ...complaintDetails,
      user: citizenId,
      status: 'RESOLVED',
    });

    const response = await request(app)
      .patch(`/api/complaints/${complaint._id}/escalate`)
      .set('Authorization', `Bearer ${officerToken}`);

    expect(response.statusCode).toBe(400);
  });

  test('prevents escalation beyond the highest authority', async () => {
    const complaint = await Complaint.create({
      ...complaintDetails,
      user: citizenId,
      currentLevel: 'TOP_LEVEL',
    });

    const response = await request(app)
      .patch(`/api/complaints/${complaint._id}/escalate`)
      .set('Authorization', `Bearer ${officerToken}`);

    expect(response.statusCode).toBe(400);
  });

  test('assigns complaint ownership to the authenticated citizen', async () => {
    const anotherCitizen = await User.create({
      name: 'Another Citizen',
      email: 'another@test.com',
      password: 'AnotherPass123',
    });

    const response = await createComplaint(citizenToken, {
      ...complaintDetails,
      user: anotherCitizen._id,
    });

    expect(response.statusCode).toBe(201);
    expect(response.body.complaint.user).toBe(citizenId);
    expect(response.body.complaint.user).not.toBe(
      anotherCitizen._id.toString()
    );
  });

  test('rejects complaint creation without authentication', async () => {
    const response = await request(app)
      .post('/api/complaints')
      .send(complaintDetails);

    expect(response.statusCode).toBe(401);
  });

  test('returns only the authenticated citizen complaints', async () => {
    await createComplaint();

    const anotherCitizen = await User.create({
      name: 'Private Citizen',
      email: 'private@test.com',
      password: 'PrivatePass123',
    });

    await Complaint.create({
      ...complaintDetails,
      user: anotherCitizen._id,
    });

    const response = await request(app)
      .get('/api/complaints')
      .set('Authorization', `Bearer ${citizenToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.count).toBe(1);
    expect(response.body.complaints[0].user._id.toString()).toBe(citizenId);
  });

  test('prevents a citizen from viewing another citizen complaint', async () => {
    const anotherCitizen = await User.create({
      name: 'Private Citizen',
      email: 'private@test.com',
      password: 'PrivatePass123',
    });

    const complaint = await Complaint.create({
      ...complaintDetails,
      user: anotherCitizen._id,
    });

    const response = await request(app)
      .get(`/api/complaints/${complaint._id}`)
      .set('Authorization', `Bearer ${citizenToken}`);

    expect(response.statusCode).toBe(404);
  });

  test('prevents citizens from changing complaint status', async () => {
    const complaintResponse = await createComplaint();
    const complaintId = complaintResponse.body.complaint._id;

    const response = await request(app)
      .patch(`/api/complaints/${complaintId}/status`)
      .set('Authorization', `Bearer ${citizenToken}`)
      .send({ status: 'RESOLVED' });

    expect(response.statusCode).toBe(403);
  });

  test('prevents citizens from escalating complaints', async () => {
    const complaintResponse = await createComplaint();
    const complaintId = complaintResponse.body.complaint._id;

    const response = await request(app)
      .patch(`/api/complaints/${complaintId}/escalate`)
      .set('Authorization', `Bearer ${citizenToken}`);

    expect(response.statusCode).toBe(403);
  });

  test('allows a citizen to submit a follow-up', async () => {
    const complaintResponse = await createComplaint();
    const complaintId = complaintResponse.body.complaint._id;

    const response = await request(app)
      .post(`/api/complaints/${complaintId}/follow-ups`)
      .set('Authorization', `Bearer ${citizenToken}`)
      .send({
        description: 'The issue is still not resolved.',
      });

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
  });

  test('persists complaint history and the complete activity timeline', async () => {
    const created = await createComplaint();
    const complaintId = created.body.complaint._id;

    const historyResponse = await request(app)
      .get('/api/complaints')
      .set('Authorization', `Bearer ${citizenToken}`);

    expect(historyResponse.statusCode).toBe(200);
    expect(historyResponse.body.complaints.map((item) => item._id))
      .toContain(complaintId);

    const followUpResponse = await request(app)
      .post(`/api/complaints/${complaintId}/follow-ups`)
      .set('Authorization', `Bearer ${citizenToken}`)
      .send({ description: 'The issue remains unresolved.' });

    expect(followUpResponse.statusCode).toBe(200);

    const escalationResponse = await request(app)
      .patch(`/api/complaints/${complaintId}/escalate`)
      .set('Authorization', `Bearer ${officerToken}`);

    expect(escalationResponse.statusCode).toBe(200);

    const resolutionResponse = await request(app)
      .patch(`/api/complaints/${complaintId}/status`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ status: 'RESOLVED' });

    expect(resolutionResponse.statusCode).toBe(200);

    const detailsResponse = await request(app)
      .get(`/api/complaints/${complaintId}`)
      .set('Authorization', `Bearer ${citizenToken}`);
    const persistedComplaint = await Complaint.findById(complaintId).lean();

    expect(detailsResponse.statusCode).toBe(200);
    expect(persistedComplaint.status).toBe('RESOLVED');
    expect(persistedComplaint.currentLevel).toBe('LEVEL_2');
    expect(persistedComplaint.timeline.map((event) => event.type)).toEqual([
      'SUBMITTED',
      'FOLLOW_UP',
      'ESCALATE',
      'RESOLVE',
    ]);
    expect(persistedComplaint.timeline.every((event) => event.performedBy))
      .toBe(true);
  });

  test('does not allow a citizen to add a follow-up to another citizen complaint', async () => {
    const anotherCitizen = await User.create({
      name: 'Private Citizen',
      email: 'private-followup@test.com',
      password: 'PrivatePass123',
    });
    const complaint = await Complaint.create({
      ...complaintDetails,
      user: anotherCitizen._id,
    });

    const response = await request(app)
      .post(`/api/complaints/${complaint._id}/follow-ups`)
      .set('Authorization', `Bearer ${citizenToken}`)
      .send({ description: 'This update should not be accepted.' });

    const persistedComplaint = await Complaint.findById(complaint._id).lean();

    expect(response.statusCode).toBe(404);
    expect(persistedComplaint.timeline).toHaveLength(0);
  });

  test('allows an officer to update complaint status', async () => {
    const complaintResponse = await createComplaint();
    const complaintId = complaintResponse.body.complaint._id;

    const response = await request(app)
      .patch(`/api/complaints/${complaintId}/status`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ status: 'IN_PROGRESS' });

    expect(response.statusCode).toBe(200);
    expect(response.body.complaint.status).toBe('IN_PROGRESS');
  });

  test('keeps a complaint resolved when progress and resolution updates race', async () => {
    const complaintResponse = await createComplaint();
    const complaintId = complaintResponse.body.complaint._id;

    const responses = await Promise.all([
      request(app)
        .patch(`/api/complaints/${complaintId}/status`)
        .set('Authorization', `Bearer ${officerToken}`)
        .send({ status: 'IN_PROGRESS' }),
      request(app)
        .patch(`/api/complaints/${complaintId}/status`)
        .set('Authorization', `Bearer ${officerToken}`)
        .send({ status: 'RESOLVED' }),
    ]);
    const persistedComplaint = await Complaint.findById(complaintId).lean();

    expect(responses.some((response) => response.statusCode === 200)).toBe(true);
    expect(persistedComplaint.status).toBe('RESOLVED');
    expect(persistedComplaint.timeline.map((event) => event.type))
      .toContain('RESOLVE');
  });

  test('allows an officer to escalate a complaint', async () => {
    const complaintResponse = await createComplaint();
    const complaintId = complaintResponse.body.complaint._id;

    const response = await request(app)
      .patch(`/api/complaints/${complaintId}/escalate`)
      .set('Authorization', `Bearer ${officerToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.complaint.currentLevel).toBe('LEVEL_2');
  });
});
