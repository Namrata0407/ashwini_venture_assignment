import client from './client';

export async function listTasks({ search, status } = {}) {
  const params = {};
  if (search) params.search = search;
  if (status) params.status = status;
  const { data } = await client.get('/tasks', { params });
  return data.tasks;
}

export async function createTask({ title, description, status, order }) {
  const { data } = await client.post('/tasks', { title, description, status, order });
  return data;
}

export async function updateTask(id, patch) {
  const { data } = await client.put(`/tasks/${id}`, patch);
  return data;
}

export async function deleteTask(id) {
  await client.delete(`/tasks/${id}`);
}
