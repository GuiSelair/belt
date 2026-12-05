import { createTask } from '@/tasks/createTask';

/** Large sheets stay on the worker instead of freezing the page. */
const CSV_TASK_TIMEOUT_MS = 60_000;

const options = { timeoutMs: CSV_TASK_TIMEOUT_MS };

export const parseCsvTask = createTask('parseCsv', options);
export const serializeCsvTask = createTask('serializeCsv', options);
