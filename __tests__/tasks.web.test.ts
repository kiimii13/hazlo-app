const mockStorage = new Map<string, string>();

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async (key: string) => mockStorage.get(key) ?? null),
  setItem: jest.fn(async (key: string, value: string) => {
    mockStorage.set(key, value);
  }),
  removeItem: jest.fn(async (key: string) => {
    mockStorage.delete(key);
  }),
}));

import type { Task } from '@/lib/tasks';
const { deleteTask, insertTask, loadTasks, updateTask } = require('../src/lib/tasks.ts');

const taskA: Task = {
  id: 'task-a',
  userId: 'user-a',
  title: 'Tarea A',
  description: 'Descripción A',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const taskB: Task = {
  ...taskA,
  id: 'task-b',
  userId: 'user-b',
  title: 'Tarea B',
};

describe('aislamiento web de tareas', () => {
  beforeEach(() => {
    mockStorage.clear();
    jest.clearAllMocks();
  });

  test('no permite leer, editar ni eliminar tareas de otra cuenta', async () => {
    await insertTask(taskA);
    await insertTask(taskB);

    await updateTask({ ...taskA, userId: 'user-b', title: 'Cambio no autorizado' });
    await deleteTask(taskA.id, 'user-b');

    await expect(loadTasks('user-a')).resolves.toEqual([taskA]);
    await expect(loadTasks('user-b')).resolves.toEqual([taskB]);
  });
});
