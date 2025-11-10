import { io } from 'socket.io-client'

const SOCKET_URL = import.meta.env.VITE_API_BASE || 'http://localhost:3000'

let socket = null
let isConnected = false
let pendingRooms = {
  user: null,
  projects: new Set()
}

export function getSocket() {
  if (!socket) {
    socket = io(SOCKET_URL, { autoConnect: false })
    
    // Setup reconnection logic
    socket.on('connect', () => {
      isConnected = true
      
      // Rejoin rooms after reconnection
      if (pendingRooms.user) {
        joinUserRoom(pendingRooms.user)
      }
      
      pendingRooms.projects.forEach(projectId => {
        joinProjectRoom(projectId)
      })
    })
    
    socket.on('disconnect', () => {
      isConnected = false
    })
  }
  return socket
}

export function connectSocket(userId) {
  pendingRooms.user = userId
  const s = getSocket()
  if (!s.connected) {
    s.connect()
    s.emit('joinUser', userId)
  }
}

export function joinUserRoom(userId) {
  pendingRooms.user = userId
  const s = getSocket()
  s.emit('joinUser', userId)
}

export function joinProjectRoom(projectId) {
  pendingRooms.projects.add(projectId)
  const s = getSocket()
  s.emit('joinProject', projectId)
}

export function leaveProjectRoom(projectId) {
  pendingRooms.projects.delete(projectId)
  const s = getSocket()
  // server does not support explicit leave; rely on room tracking
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect()
    socket = null
    isConnected = false
    pendingRooms = {
      user: null,
      projects: new Set()
    }
  }
}