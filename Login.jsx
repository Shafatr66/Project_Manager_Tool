import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { login, setAuth } from '../api.js'
import { connectSocket } from '../socket.js'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()

  async function onSubmit(e) {
    e.preventDefault()
    setError('')
    try {
      const { token, user } = await login(email, password)
      setAuth(token, user)
      connectSocket(user.id)
      navigate('/')
    } catch (err) {
      setError(err?.response?.data?.error || 'Login failed')
    }
  }

  return (
    <div className="auth-container">
      <h2>Login</h2>
      <form onSubmit={onSubmit} className="auth-form">
        <label>Email</label>
        <input value={email} onChange={(e)=>setEmail(e.target.value)} type="email" required />
        <label>Password</label>
        <input value={password} onChange={(e)=>setPassword(e.target.value)} type="password" required />
        {error && <div className="error">{error}</div>}
        <button type="submit">Login</button>
      </form>
      <p>Don’t have an account? <Link to="/register">Register</Link></p>
    </div>
  )
}