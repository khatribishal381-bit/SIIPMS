import { useState } from 'react'
import { GraduationCap } from 'lucide-react'

export default function LoginPage({ onEnter }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function signIn(event) {
    event.preventDefault()
    setError('')
    if (!email.trim() || !password) { setError('Enter your email and password.'); return }
    setBusy(true)
    try { await onEnter(email.trim(), password) }
    catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }
  return <div className="si-login-wrap"><div className="si-login-panel">
    <div className="si-login-mark"><GraduationCap size={27} strokeWidth={1.7}/></div>
    <h1>SIIPMS</h1>
    <p className="si-login-subtitle">CIHE internship &amp; industry project portal</p>
    <p className="si-login-prompt">Sign in with your account. Contact an administrator if you need access.</p>
    <form onSubmit={signIn} className="si-login-form">
      <label htmlFor="login-email">Email</label>
      <input id="login-email" type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} placeholder="name@student.cihe.edu.au" required/>
      <label htmlFor="login-password">Password</label>
      <input id="login-password" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter your password" required/>
      {error && <p className="si-login-error" role="alert">{error}</p>}
      <button type="submit" disabled={busy} className="si-login-submit">{busy ? 'Signing in…' : 'Sign in'}</button>
    </form>
  </div></div>
}
