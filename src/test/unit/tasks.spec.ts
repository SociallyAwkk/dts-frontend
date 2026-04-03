import {
  buildTaskSummary,
  createTaskViewModel,
  createTaskViewModels,
  filterTasksForView,
  validateCreateTaskForm,
  validateStatusForm,
} from '../../main/utils/tasks';

describe('task utilities', () => {
  test('validateCreateTaskForm should require title, due date, and status', () => {
    const result = validateCreateTaskForm({
      description: '',
      dueDateTime: '',
      status: '',
      title: '',
    });

    expect(result.errors).toHaveLength(3);
    expect(result.payload).toBeUndefined();
  });

  test('validateCreateTaskForm should normalise a valid payload for the API', () => {
    const result = validateCreateTaskForm({
      description: 'Prepare chronology note',
      dueDateTime: '2026-04-05T14:30',
      status: 'TODO',
      title: 'Prepare note',
    });

    expect(result.errors).toHaveLength(0);
    expect(result.payload).toEqual({
      description: 'Prepare chronology note',
      dueDate: '2026-04-05T14:30:00',
      status: 'TODO',
      title: 'Prepare note',
    });
  });

  test('validateStatusForm should reject selecting the current status', () => {
    const result = validateStatusForm('IN_PROGRESS', {
      status: 'IN_PROGRESS',
    });

    expect(result.errors).toHaveLength(1);
    expect(result.errors[0].text).toContain('Choose a different status');
    expect(result.payload).toBeUndefined();
  });

  test('createTaskViewModel and buildTaskSummary should derive display data', () => {
    const task = {
      createdDate: '2026-04-01T09:00:00',
      description: '',
      dueDate: '2026-04-05T14:00:00',
      id: 99,
      status: 'TODO' as const,
      title: 'Review evidence bundle',
    };

    const taskViewModel = createTaskViewModel(task);
    const summary = buildTaskSummary([task]);

    expect(taskViewModel.descriptionText).toBe('No description provided.');
    expect(taskViewModel.statusLabel).toBe('To do');
    expect(summary).toMatchObject({
      done: 0,
      inProgress: 0,
      total: 1,
      todo: 1,
    });
  });

  test('createTaskViewModels should sort overdue first and done last', () => {
    const tasks = [
      {
        createdDate: '2026-04-01T09:00:00',
        description: '',
        dueDate: '2026-04-10T14:00:00',
        id: 1,
        status: 'DONE' as const,
        title: 'Completed task',
      },
      {
        createdDate: '2026-04-01T09:00:00',
        description: '',
        dueDate: '2026-03-10T14:00:00',
        id: 2,
        status: 'TODO' as const,
        title: 'Overdue task',
      },
      {
        createdDate: '2026-04-01T09:00:00',
        description: '',
        dueDate: '2026-05-10T14:00:00',
        id: 3,
        status: 'IN_PROGRESS' as const,
        title: 'Active task',
      },
    ];

    const sorted = createTaskViewModels(tasks);

    expect(sorted.map(task => task.id)).toEqual([2, 3, 1]);
  });

  test('filterTasksForView should keep only overdue tasks when requested', () => {
    const tasks = createTaskViewModels([
      {
        createdDate: '2026-04-01T09:00:00',
        description: '',
        dueDate: '2026-03-10T14:00:00',
        id: 2,
        status: 'TODO' as const,
        title: 'Overdue task',
      },
      {
        createdDate: '2026-04-01T09:00:00',
        description: '',
        dueDate: '2026-05-10T14:00:00',
        id: 3,
        status: 'IN_PROGRESS' as const,
        title: 'Active task',
      },
    ]);

    expect(filterTasksForView(tasks, 'overdue').map(task => task.id)).toEqual([2]);
  });
});
