import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { listProjects, createProject, getNotifications, markNotificationRead, getUser } from '../api.js'
import { connectSocket, getSocket } from '../socket.js'

export default function Dashboard() {
  const [projects, setProjects] = useState([])
  const [name, setName] = useState('')
  const [desc, setDesc] = useState('')
  const [notifications, setNotifications] = useState([])
  const navigate = useNavigate()

  useEffect(() => {
    const user = getUser()
    if (user) connectSocket(user.id)
    refresh()
    loadNotifications()
    const s = getSocket()
    s.on('notification', (n) => {
      setNotifications((prev) => [n, ...prev])
    })
    return () => {
      s.off('notification')
    }
  }, [])

  async function refresh() {
    const ps = await listProjects()
    setProjects(ps)
  }

  async function loadNotifications() {
    const ns = await getNotifications()
    setNotifications(ns)
  }

  async function onCreateProject(e) {
    e.preventDefault()
    if (!name) return
    const { project } = await createProject(name, desc)
    setName(''); setDesc('')
    await refresh()
    navigate(`/projects/${project.id}`)
  }

  async function readNotification(id) {
    await markNotificationRead(id)
    setNotifications((prev)=>prev.filter(n=>n.id!==id))
  }

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <h2>Your Projects</h2>
        <div className="notifications">
          <span>Notifications ({notifications.length})</span>
          <div className="notif-list">
            {notifications.map(n => (
              <div key={n.id} className="notif-item">
                <span>{n.type}</span>
                <button onClick={()=>readNotification(n.id)}>Mark read</button>
              </div>
            ))}
          </div>
        </div>
      </header>

      <form onSubmit={onCreateProject} className="project-form">
        <input placeholder="Project name" value={name} onChange={(e)=>setName(e.target.value)} />
        <input placeholder="Description" value={desc} onChange={(e)=>setDesc(e.target.value)} />
        <button type="submit">Create Project</button>
      </form>

      <ul className="project-list">
        {projects.map(p => (
          <li key={p.id}>
            <button onClick={()=>navigate(`/projects/${p.id}`)}>{p.name}</button>
          </li>
        ))}
      </ul>
    </div>
  )
}