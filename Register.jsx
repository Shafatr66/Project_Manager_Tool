import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { register, setAuth } from '../api.js'
import { connectSocket } from '../socket.js'

export default function Register() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()

  async function onSubmit(e) {
    e.preventDefault()
    setError('')
    try {
      const { token, user } = await register(name, email, password)
      setAuth(token, user)
      connectSocket(user.id)
      navigate('/')
    } catch (err) {
      setError(err?.response?.data?.error || 'Registration failed')
    }
  }

  return (
    <div className="auth-container">
      <h2>Register</h2>
      <form onSubmit={onSubmit} className="auth-form">
        <label>Name</label>
        <input value={name} onChange={(e)=>setName(e.target.value)} required />
        <label>Email</label>
        <input value={email} onChange={(e)=>setEmail(e.target.value)} type="email" required />
        <label>Password</label>
        <input value={password} onChange={(e)=>setPassword(e.target.value)} type="password" required />
        {error && <div className="error">{error}</div>}
        <button type="submit">Create Account</button>
      </form>
      <p>Already have an account? <Link to="/login">Login</Link></p>
    </div>
  )
}