import axios from 'axios'

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:3000'

export function getToken() {
  return localStorage.getItem('pm_token')
}

export function setAuth(token, user) {
  localStorage.setItem('pm_token', token)
  localStorage.setItem('pm_user', JSON.stringify(user))
}

export function clearAuth() {
  localStorage.removeItem('pm_token')
  localStorage.removeItem('pm_user')
}

export function getUser() {
  const raw = localStorage.getItem('pm_user')
  return raw ? JSON.parse(raw) : null
}

export const api = axios.create({
  baseURL: API_BASE
})

api.interceptors.request.use((config) => {
  const token = getToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Auth
export async function register(name, email, password) {
  const { data } = await api.post('/api/auth/register', { name, email, password })
  return data
}

export async function login(email, password) {
  const { data } = await api.post('/api/auth/login', { email, password })
  return data
}

export async function me() {
  const { data } = await api.get('/api/me')
  return data.user
}

// Projects
export async function listProjects() {
  const { data } = await api.get('/api/projects')
  return data.projects
}

export async function createProject(name, description) {
  const { data } = await api.post('/api/projects', { name, description })
  return data
}

export async function inviteMember(projectId, email) {
  const { data } = await api.post(`/api/projects/${projectId}/members`, { email })
  return data
}

// Boards & Lists
export async function getBoards(projectId) {
  const { data } = await api.get(`/api/projects/${projectId}/boards`)
  return data.boards
}

export async function getLists(boardId) {
  const { data } = await api.get(`/api/boards/${boardId}/lists`)
  return data.lists
}

export async function createList(boardId, name) {
  const { data } = await api.post(`/api/boards/${boardId}/lists`, { name })
  return data.list
}

// Tasks & Comments
export async function getTasks(listId) {
  const { data } = await api.get(`/api/lists/${listId}/tasks`)
  return data.tasks
}

export async function createTask(listId, payload) {
  const { data } = await api.post(`/api/lists/${listId}/tasks`, payload)
  return data.task
}

export async function updateTask(taskId, payload) {
  const { data } = await api.patch(`/api/tasks/${taskId}`, payload)
  return data.task
}

export async function getComments(taskId) {
  const { data } = await api.get(`/api/tasks/${taskId}/comments`)
  return data.comments
}

export async function addComment(taskId, content) {
  const { data } = await api.post(`/api/tasks/${taskId}/comments`, { content })
  return data.comment
}

// Notifications
export async function getNotifications() {
  const { data } = await api.get('/api/notifications')
  return data.notifications
}

export async function markNotificationRead(id) {
  const { data } = await api.post(`/api/notifications/${id}/read`)
  return data
}

// Logout helper for UI components
export function logout() {
  clearAuth()
}