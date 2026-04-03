import { CreateTaskRequest, TASK_STATUSES, TaskResponse, TaskStatus, UpdateTaskStatusRequest } from '../types/tasks';

export interface StatusOption {
  text: string;
  value: TaskStatus;
}

export interface TaskCreateFormValues {
  description: string;
  dueDateTime: string;
  status: string;
  title: string;
}

export interface TaskStatusFormValues {
  status: string;
}

export interface TaskSummary {
  done: number;
  inProgress: number;
  overdue: number;
  total: number;
  todo: number;
}

export type TaskListFilter = 'all' | 'in-progress' | 'overdue' | 'todo';

export interface TaskFilterOption {
  count: number;
  href: string;
  isActive: boolean;
  key: TaskListFilter;
  label: string;
}

export interface TaskViewModel extends TaskResponse {
  createdDateDisplay: string;
  descriptionText: string;
  dueDateDisplay: string;
  isOverdue: boolean;
  statusLabel: string;
  statusTagClass: string;
}

type CreateTaskField = 'description' | 'dueDateTime' | 'form' | 'status' | 'title';
type StatusField = 'form' | 'status';

export interface ValidationError<TField extends string> {
  field: TField;
  href: string;
  text: string;
}

export interface CreateTaskValidationResult {
  errors: ValidationError<CreateTaskField>[];
  payload?: CreateTaskRequest;
  values: TaskCreateFormValues;
}

export interface StatusValidationResult {
  errors: ValidationError<StatusField>[];
  payload?: UpdateTaskStatusRequest;
  values: TaskStatusFormValues;
}

const dateTimeFormatter = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

const readString = (value: unknown): string => (typeof value === 'string' ? value : '');

const isTaskStatus = (value: string): value is TaskStatus => TASK_STATUSES.includes(value as TaskStatus);

const toLocalDate = (value: string): Date => new Date(value);

const isTaskOverdue = (task: Pick<TaskResponse, 'dueDate' | 'status'>): boolean =>
  task.status !== 'DONE' && toLocalDate(task.dueDate).getTime() < Date.now();

const getTaskSortRank = (task: TaskResponse): number => {
  if (isTaskOverdue(task)) {
    return 0;
  }

  if (task.status === 'DONE') {
    return 2;
  }

  return 1;
};

const buildHref = (field: string): string => `#${field}`;

const normalizeDateTimeForApi = (value: string): string => (value.length === 16 ? `${value}:00` : value);

export const buildTaskSummary = (tasks: TaskResponse[]): TaskSummary => {
  const now = Date.now();

  return tasks.reduce<TaskSummary>(
    (summary, task) => {
      summary.total += 1;

      if (task.status === 'TODO') {
        summary.todo += 1;
      }

      if (task.status === 'IN_PROGRESS') {
        summary.inProgress += 1;
      }

      if (task.status === 'DONE') {
        summary.done += 1;
      }

      if (task.status !== 'DONE' && toLocalDate(task.dueDate).getTime() < now) {
        summary.overdue += 1;
      }

      return summary;
    },
    {
      done: 0,
      inProgress: 0,
      overdue: 0,
      total: 0,
      todo: 0,
    }
  );
};

export const createTaskFormValues = (body: Record<string, unknown>): TaskCreateFormValues => ({
  description: readString(body.description).trim(),
  dueDateTime: readString(body.dueDateTime).trim(),
  status: readString(body.status).trim(),
  title: readString(body.title).trim(),
});

export const createTaskViewModel = (task: TaskResponse): TaskViewModel => ({
  ...task,
  createdDateDisplay: dateTimeFormatter.format(toLocalDate(task.createdDate)),
  descriptionText: task.description?.trim() || 'No description provided.',
  dueDateDisplay: dateTimeFormatter.format(toLocalDate(task.dueDate)),
  isOverdue: isTaskOverdue(task),
  statusLabel: getStatusLabel(task.status),
  statusTagClass: getStatusTagClass(task.status),
});

export const createTaskViewModels = (tasks: TaskResponse[]): TaskViewModel[] =>
  tasks
    .slice()
    .sort((left, right) => {
      const rankDifference = getTaskSortRank(left) - getTaskSortRank(right);

      if (rankDifference !== 0) {
        return rankDifference;
      }

      const dueDateDifference = toLocalDate(left.dueDate).getTime() - toLocalDate(right.dueDate).getTime();

      if (dueDateDifference !== 0) {
        return dueDateDifference;
      }

      const createdDateDifference =
        toLocalDate(left.createdDate).getTime() - toLocalDate(right.createdDate).getTime();

      if (createdDateDifference !== 0) {
        return createdDateDifference;
      }

      return left.id - right.id;
    })
    .map(createTaskViewModel);

export const createValidationErrors = <TField extends string>(
  errors: ValidationError<TField>[]
): { href: string; text: string }[] => errors.map(({ href, text }) => ({ href, text }));

export const getFieldErrors = <TField extends string>(
  errors: ValidationError<TField>[]
): Partial<Record<TField, string>> =>
  errors.reduce<Partial<Record<TField, string>>>((fieldErrors, error) => {
    if (!fieldErrors[error.field]) {
      fieldErrors[error.field] = error.text;
    }

    return fieldErrors;
  }, {});

export const getStatusLabel = (status: TaskStatus): string => {
  switch (status) {
    case 'DONE':
      return 'Done';
    case 'IN_PROGRESS':
      return 'In progress';
    case 'TODO':
      return 'To do';
    default:
      return status;
  }
};

export const getStatusOptions = (): StatusOption[] =>
  TASK_STATUSES.map(status => ({
    text: getStatusLabel(status),
    value: status,
  }));

export const getStatusTagClass = (status: TaskStatus): string => {
  switch (status) {
    case 'DONE':
      return 'govuk-tag--green';
    case 'IN_PROGRESS':
      return 'govuk-tag--blue';
    case 'TODO':
      return 'govuk-tag--grey';
    default:
      return '';
  }
};

export const buildTaskFilterOptions = (
  summary: TaskSummary,
  selectedFilter: TaskListFilter
): TaskFilterOption[] => [
  {
    count: summary.total,
    href: '/tasks',
    isActive: selectedFilter === 'all',
    key: 'all',
    label: 'All tasks',
  },
  {
    count: summary.todo,
    href: '/tasks?view=todo',
    isActive: selectedFilter === 'todo',
    key: 'todo',
    label: 'To do',
  },
  {
    count: summary.inProgress,
    href: '/tasks?view=in-progress',
    isActive: selectedFilter === 'in-progress',
    key: 'in-progress',
    label: 'In progress',
  },
  {
    count: summary.overdue,
    href: '/tasks?view=overdue',
    isActive: selectedFilter === 'overdue',
    key: 'overdue',
    label: 'Overdue',
  },
];

export const filterTasksForView = (tasks: TaskViewModel[], filter: TaskListFilter): TaskViewModel[] => {
  switch (filter) {
    case 'todo':
      return tasks.filter(task => task.status === 'TODO');
    case 'in-progress':
      return tasks.filter(task => task.status === 'IN_PROGRESS');
    case 'overdue':
      return tasks.filter(task => task.isOverdue);
    case 'all':
    default:
      return tasks;
  }
};

export const getFilterEmptyState = (filter: TaskListFilter): { body: string; title: string } => {
  switch (filter) {
    case 'todo':
      return {
        body: 'There are no tasks waiting to be started.',
        title: 'No to do tasks',
      };
    case 'in-progress':
      return {
        body: 'There are no tasks currently in progress.',
        title: 'No in progress tasks',
      };
    case 'overdue':
      return {
        body: 'There are no overdue tasks in the queue.',
        title: 'No overdue tasks',
      };
    case 'all':
    default:
      return {
        body: 'Create the first task to start tracking casework deadlines and progress.',
        title: 'No tasks yet',
      };
  }
};

export const resolveTaskListFilter = (value: unknown): TaskListFilter => {
  if (value === 'todo' || value === 'in-progress' || value === 'overdue') {
    return value;
  }

  return 'all';
};

export const statusFormValues = (body: Record<string, unknown>): TaskStatusFormValues => ({
  status: readString(body.status).trim(),
});

export const toDateTimeLocalValue = (value?: string): string => {
  if (!value) {
    return '';
  }

  const date = toLocalDate(value);

  if (Number.isNaN(date.getTime())) {
    return '';
  }

  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  const hours = `${date.getHours()}`.padStart(2, '0');
  const minutes = `${date.getMinutes()}`.padStart(2, '0');

  return `${year}-${month}-${day}T${hours}:${minutes}`;
};

export const validateCreateTaskForm = (values: TaskCreateFormValues): CreateTaskValidationResult => {
  const errors: ValidationError<CreateTaskField>[] = [];

  if (!values.title) {
    errors.push({
      field: 'title',
      href: buildHref('title'),
      text: 'Enter a task title',
    });
  }

  if (!values.dueDateTime) {
    errors.push({
      field: 'dueDateTime',
      href: buildHref('dueDateTime'),
      text: 'Enter a due date and time',
    });
  } else if (Number.isNaN(toLocalDate(values.dueDateTime).getTime())) {
    errors.push({
      field: 'dueDateTime',
      href: buildHref('dueDateTime'),
      text: 'Enter a valid due date and time',
    });
  }

  if (!values.status) {
    errors.push({
      field: 'status',
      href: buildHref('status'),
      text: 'Choose a task status',
    });
  } else if (!isTaskStatus(values.status)) {
    errors.push({
      field: 'status',
      href: buildHref('status'),
      text: 'Choose a valid task status',
    });
  }

  if (errors.length > 0) {
    return { errors, values };
  }

  const status = values.status as TaskStatus;

  return {
    errors,
    payload: {
      description: values.description || undefined,
      dueDate: normalizeDateTimeForApi(values.dueDateTime),
      status,
      title: values.title,
    },
    values,
  };
};

export const validateStatusForm = (currentStatus: TaskStatus, values: TaskStatusFormValues): StatusValidationResult => {
  const errors: ValidationError<StatusField>[] = [];

  if (!values.status) {
    errors.push({
      field: 'status',
      href: buildHref('status'),
      text: 'Choose a new status',
    });
  } else if (!isTaskStatus(values.status)) {
    errors.push({
      field: 'status',
      href: buildHref('status'),
      text: 'Choose a valid status',
    });
  } else if (values.status === currentStatus) {
    errors.push({
      field: 'status',
      href: buildHref('status'),
      text: 'Choose a different status to update this task',
    });
  }

  if (errors.length > 0) {
    return { errors, values };
  }

  const status = values.status as TaskStatus;

  return {
    errors,
    payload: {
      status,
    },
    values,
  };
};
