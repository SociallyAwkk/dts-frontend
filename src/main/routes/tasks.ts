import { HTTPError } from '../HttpError';
import { taskApi } from '../services/taskApi';
import { isApiError } from '../types/tasks';
import {
  buildTaskSummary,
  buildTaskFilterOptions,
  createTaskFormValues,
  createTaskViewModel,
  createTaskViewModels,
  createValidationErrors,
  filterTasksForView,
  getFilterEmptyState,
  getFieldErrors,
  getStatusOptions,
  resolveTaskListFilter,
  statusFormValues,
  validateCreateTaskForm,
  validateStatusForm,
} from '../utils/tasks';

import { Application } from 'express';

interface BannerContent {
  heading: string;
  text: string;
}

const createBanner = (heading: string, text: string): BannerContent => ({
  heading,
  text,
});

const getListBanner = (value: unknown): BannerContent | undefined => {
  switch (value) {
    case 'created':
      return createBanner('Task created', 'The new task has been added to the caseworker queue.');
    case 'deleted':
      return createBanner('Task deleted', 'The task has been removed from the tracker.');
    default:
      return undefined;
  }
};

const getTaskBanner = (value: unknown): BannerContent | undefined => {
  if (value === 'status-updated') {
    return createBanner('Status updated', 'The task status has been updated successfully.');
  }

  return undefined;
};

const parseTaskId = (idParam: string): number => {
  const taskId = Number.parseInt(idParam, 10);

  if (!Number.isInteger(taskId) || taskId < 1) {
    throw new HTTPError('Task not found', 404);
  }

  return taskId;
};

const resolveTaskActionPath = (taskId: number, action: unknown): string => {
  switch (action) {
    case 'delete':
      return `/tasks/${taskId}/delete`;
    case 'status':
      return `/tasks/${taskId}/status`;
    case 'view':
    default:
      return `/tasks/${taskId}`;
  }
};

const toHttpError = (error: unknown, fallbackMessage: string): HTTPError => {
  if (error instanceof HTTPError) {
    return error;
  }

  if (isApiError(error)) {
    if (error.status === 404) {
      return new HTTPError('Task not found', 404);
    }

    return new HTTPError(error.problem?.detail || fallbackMessage, 502);
  }

  return new HTTPError(fallbackMessage, 500);
};

export default function (app: Application): void {
  app.get('/tasks', async (req, res, next) => {
    try {
      const selectedFilter = resolveTaskListFilter(req.query.view);
      const tasks = createTaskViewModels(await taskApi.getAllTasks());
      const summary = buildTaskSummary(tasks);
      const filteredTasks = filterTasksForView(tasks, selectedFilter);

      res.render('tasks/list', {
        emptyState: getFilterEmptyState(selectedFilter),
        filterOptions: buildTaskFilterOptions(summary, selectedFilter),
        pageTitle: 'Case tasks',
        selectedFilter,
        successBanner: getListBanner(req.query.success),
        summary,
        tasks: filteredTasks,
      });
    } catch (error) {
      next(toHttpError(error, 'Unable to load tasks right now.'));
    }
  });

  app.get('/tasks/new', (_req, res) => {
    res.render('tasks/create', {
      errors: [],
      fieldErrors: {},
      pageTitle: 'Create task',
      statusOptions: getStatusOptions(),
      values: {
        description: '',
        dueDateTime: '',
        status: 'TODO',
        title: '',
      },
    });
  });

  app.post('/tasks', async (req, res, next) => {
    const values = createTaskFormValues(req.body as Record<string, unknown>);
    const validation = validateCreateTaskForm(values);

    if (validation.errors.length > 0) {
      res.status(400).render('tasks/create', {
        errors: createValidationErrors(validation.errors),
        fieldErrors: getFieldErrors(validation.errors),
        pageTitle: 'Create task',
        statusOptions: getStatusOptions(),
        values: validation.values,
      });
      return;
    }

    try {
      await taskApi.createTask(validation.payload!);
      res.redirect('/tasks?success=created');
    } catch (error) {
      if (isApiError(error) && error.status === 400) {
        const errors = [
          ...validation.errors,
          {
            field: 'form' as const,
            href: '#title',
            text: error.problem?.detail || 'Unable to create the task with the details provided.',
          },
        ];

        res.status(400).render('tasks/create', {
          errors: createValidationErrors(errors),
          fieldErrors: getFieldErrors(errors),
          pageTitle: 'Create task',
          statusOptions: getStatusOptions(),
          values: validation.values,
        });
        return;
      }

      next(toHttpError(error, 'Unable to create the task right now.'));
    }
  });

  app.get('/tasks/:id', async (req, res, next) => {
    try {
      const task = createTaskViewModel(await taskApi.getTaskById(parseTaskId(req.params.id)));
      res.render('tasks/detail', {
        pageTitle: task.title,
        successBanner: getTaskBanner(req.query.success),
        task,
      });
    } catch (error) {
      next(toHttpError(error, 'Unable to load the selected task.'));
    }
  });

  app.get('/tasks/:id/action', (req, res) => {
    const taskId = parseTaskId(req.params.id);
    res.redirect(resolveTaskActionPath(taskId, req.query.choice));
  });

  app.get('/tasks/:id/status', async (req, res, next) => {
    try {
      const task = createTaskViewModel(await taskApi.getTaskById(parseTaskId(req.params.id)));
      res.render('tasks/status', {
        errors: [],
        fieldErrors: {},
        pageTitle: `Update status for ${task.title}`,
        statusOptions: getStatusOptions(),
        task,
        values: {
          status: task.status,
        },
      });
    } catch (error) {
      next(toHttpError(error, 'Unable to load this task status.'));
    }
  });

  app.post('/tasks/:id/status', async (req, res, next) => {
    try {
      const taskId = parseTaskId(req.params.id);
      const task = createTaskViewModel(await taskApi.getTaskById(taskId));
      const values = statusFormValues(req.body as Record<string, unknown>);
      const validation = validateStatusForm(task.status, values);

      if (validation.errors.length > 0) {
        res.status(400).render('tasks/status', {
          errors: createValidationErrors(validation.errors),
          fieldErrors: getFieldErrors(validation.errors),
          pageTitle: `Update status for ${task.title}`,
          statusOptions: getStatusOptions(),
          task,
          values: validation.values,
        });
        return;
      }

      try {
        await taskApi.updateTaskStatus(taskId, validation.payload!);
        res.redirect(`/tasks/${taskId}?success=status-updated`);
      } catch (error) {
        if (isApiError(error) && (error.status === 400 || error.status === 409)) {
          const errors = [
            ...validation.errors,
            {
              field: 'form' as const,
              href: '#status',
              text: error.problem?.detail || 'Unable to update the task status with that value.',
            },
          ];

          res.status(error.status).render('tasks/status', {
            errors: createValidationErrors(errors),
            fieldErrors: getFieldErrors(errors),
            pageTitle: `Update status for ${task.title}`,
            statusOptions: getStatusOptions(),
            task,
            values: validation.values,
          });
          return;
        }

        next(toHttpError(error, 'Unable to update the task status right now.'));
      }
    } catch (error) {
      next(toHttpError(error, 'Unable to load this task status.'));
    }
  });

  app.get('/tasks/:id/delete', async (req, res, next) => {
    try {
      const task = createTaskViewModel(await taskApi.getTaskById(parseTaskId(req.params.id)));
      res.render('tasks/delete', {
        pageTitle: `Delete ${task.title}`,
        task,
      });
    } catch (error) {
      next(toHttpError(error, 'Unable to load this task for deletion.'));
    }
  });

  app.post('/tasks/:id/delete', async (req, res, next) => {
    try {
      await taskApi.deleteTaskById(parseTaskId(req.params.id));
      res.redirect('/tasks?success=deleted');
    } catch (error) {
      next(toHttpError(error, 'Unable to delete the task right now.'));
    }
  });
}
