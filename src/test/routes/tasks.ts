import { app } from '../../main/app';

import { expect } from 'chai';
import nock from 'nock';
import request from 'supertest';

const apiBaseUrl = 'http://localhost:4000';

const sampleTask = {
  createdDate: '2026-04-01T09:00:00',
  description: 'Review the latest filing bundle before allocation.',
  dueDate: '2026-04-05T14:00:00',
  id: 7,
  status: 'TODO',
  title: 'Review evidence bundle',
};

/* eslint-disable jest/expect-expect */
describe('Task routes', () => {
  afterEach(() => {
    nock.cleanAll();
  });

  test('GET / should redirect to /tasks', async () => {
    await request(app)
      .get('/')
      .expect(res => {
        expect(res.status).to.equal(302);
        expect(res.headers.location).to.equal('/tasks');
      });
  });

  test('GET /tasks should render the task list', async () => {
    nock(apiBaseUrl).get('/tasks').reply(200, [sampleTask]);

    await request(app)
      .get('/tasks')
      .expect(res => {
        expect(res.status).to.equal(200);
        expect(res.text).to.contain('Review evidence bundle');
        expect(res.text).to.contain('Update status');
        expect(res.text).to.contain('<table');
      });
  });

  test('GET /tasks?view=overdue should only show overdue tasks', async () => {
    nock(apiBaseUrl)
      .get('/tasks')
      .reply(200, [
        {
          ...sampleTask,
          dueDate: '2026-03-01T09:00:00',
          id: 8,
          title: 'Overdue review',
        },
        {
          ...sampleTask,
          dueDate: '2026-06-01T09:00:00',
          id: 9,
          title: 'Future review',
        },
      ]);

    await request(app)
      .get('/tasks?view=overdue')
      .expect(res => {
        expect(res.status).to.equal(200);
        expect(res.text).to.contain('Overdue review');
        expect(res.text).to.not.contain('Future review');
      });
  });

  test('GET /tasks/:id/action should redirect to the selected task action', async () => {
    await request(app)
      .get('/tasks/7/action?choice=status')
      .expect(res => {
        expect(res.status).to.equal(302);
        expect(res.headers.location).to.equal('/tasks/7/status');
      });
  });

  test('POST /tasks should show validation errors for invalid input', async () => {
    await request(app)
      .post('/tasks')
      .type('form')
      .send({
        description: '',
        dueDateTime: '',
        status: '',
        title: '',
      })
      .expect(res => {
        expect(res.status).to.equal(400);
        expect(res.text).to.contain('Enter a task title');
        expect(res.text).to.contain('Enter a due date and time');
      });
  });

  test('POST /tasks should create a task and redirect back to the list', async () => {
    nock(apiBaseUrl)
      .post('/tasks', {
        description: 'Review the latest filing bundle before allocation.',
        dueDate: '2026-04-05T14:00:00',
        status: 'TODO',
        title: 'Review evidence bundle',
      })
      .reply(201, sampleTask);

    await request(app)
      .post('/tasks')
      .type('form')
      .send({
        description: 'Review the latest filing bundle before allocation.',
        dueDateTime: '2026-04-05T14:00',
        status: 'TODO',
        title: 'Review evidence bundle',
      })
      .expect(res => {
        expect(res.status).to.equal(302);
        expect(res.headers.location).to.equal('/tasks?success=created');
      });
  });

  test('POST /tasks/:id/status should surface backend status transition errors', async () => {
    nock(apiBaseUrl)
      .get('/tasks/7')
      .reply(200, {
        ...sampleTask,
        status: 'IN_PROGRESS',
      });
    nock(apiBaseUrl)
      .patch('/tasks/7/status', {
        status: 'DONE',
      })
      .reply(409, {
        detail: 'Requested task status transition is not allowed',
        status: 409,
        title: 'Conflict',
      });

    await request(app)
      .post('/tasks/7/status')
      .type('form')
      .send({
        status: 'DONE',
      })
      .expect(res => {
        expect(res.status).to.equal(409);
        expect(res.text).to.contain('Requested task status transition is not allowed');
      });
  });

  test('POST /tasks/:id/delete should delete the task and redirect to the list', async () => {
    nock(apiBaseUrl).delete('/tasks/7').reply(204);

    await request(app)
      .post('/tasks/7/delete')
      .expect(res => {
        expect(res.status).to.equal(302);
        expect(res.headers.location).to.equal('/tasks?success=deleted');
      });
  });
});
