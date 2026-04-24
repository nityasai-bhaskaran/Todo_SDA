import { useState } from 'react'
import { GoogleLogin } from '@react-oauth/google'
import { api } from '../api'

function Auth({ onLogin }) {
    const [isLogin, setIsLogin] = useState(true)
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        phone: '',
        password: ''
    })
    const [error, setError] = useState('')
    const [mfaStep, setMfaStep] = useState(false)
    const [mfaToken, setMfaToken] = useState('')
    const [mfaEmail, setMfaEmail] = useState('')

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value })
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')
        try {
            if (isLogin) {
                const res = await api.login({
                    email: formData.email,
                    password: formData.password
                })
                if (res.mfa_required) {
                    setMfaStep(true);
                    setMfaEmail(res.email);
                } else {
                    onLogin(res.user)
                }
            } else {
                await api.signup(formData)
                setIsLogin(true)
                setError('Account created! Please log in.')
            }
        } catch (err) {
            setError(err.message)
        }
    }

    const handleGoogleSuccess = async (credentialResponse) => {
        try {
            const res = await api.googleLogin(credentialResponse.credential)
            onLogin(res.user)
        } catch (err) {
            setError(err.message)
        }
    }

    const handleMfaSubmit = async (e) => {
        e.preventDefault()
        setError('')
        try {
            const res = await api.loginMfa(mfaEmail, mfaToken)
            onLogin(res.user)
        } catch (err) {
            setError(err.message)
        }
    }

    if (mfaStep) {
        return (
            <div className="glass-card animate-slide-up" style={{ maxWidth: '400px', width: '90%' }}>
                <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                    <h2 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>Verify It's You</h2>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                        Enter the code from your authenticator app
                    </p>
                </div>

                {error && (
                    <div className="animate-fade-in" style={{ 
                        background: 'rgba(239, 68, 68, 0.1)', 
                        border: '1px solid var(--error)', 
                        color: 'var(--error)', 
                        padding: '0.75rem', 
                        borderRadius: 'var(--radius-md)', 
                        marginBottom: '1rem',
                        fontSize: '0.875rem'
                    }}>
                        {error}
                    </div>
                )}
                
                <form onSubmit={handleMfaSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                    <div className="input-group">
                        <label>Security Code</label>
                        <input
                            type="text"
                            placeholder="000000"
                            value={mfaToken}
                            onChange={(e) => setMfaToken(e.target.value)}
                            required
                            maxLength={6}
                            className="input-field"
                            style={{ textAlign: 'center', fontSize: '1.5rem', letterSpacing: '0.5rem' }}
                        />
                    </div>
                    <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                        Verify & Continue
                    </button>
                    <button 
                        type="button" 
                        onClick={() => setMfaStep(false)} 
                        className="btn btn-ghost" 
                        style={{ width: '100%', fontSize: '0.875rem' }}
                    >
                        Back to Login
                    </button>
                </form>
            </div>
        )
    }

    return (
        <div className="glass-card animate-slide-up" style={{ maxWidth: '400px', width: '90%' }}>
            <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                <h2 style={{ fontSize: '1.875rem', marginBottom: '0.5rem' }}>
                    {isLogin ? 'Welcome Back' : 'Create Account'}
                </h2>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                    {isLogin ? 'Enter your details to access your account' : 'Start managing your tasks professionally'}
                </p>
            </div>

            {error && (
                <div className="animate-fade-in" style={{ 
                    background: error.includes('created') ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)', 
                    border: `1px solid ${error.includes('created') ? 'var(--success)' : 'var(--error)'}`, 
                    color: error.includes('created') ? 'var(--success)' : 'var(--error)', 
                    padding: '0.75rem', 
                    borderRadius: 'var(--radius-md)', 
                    marginBottom: '1.5rem',
                    fontSize: '0.875rem'
                }}>
                    {error}
                </div>
            )}

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {!isLogin && (
                    <>
                        <div className="input-group">
                            <label>Full Name</label>
                            <input
                                type="text"
                                name="name"
                                placeholder="John Doe"
                                value={formData.name}
                                onChange={handleChange}
                                required
                                className="input-field"
                            />
                        </div>
                        <div className="input-group">
                            <label>Phone Number</label>
                            <input
                                type="tel"
                                name="phone"
                                placeholder="+1 (555) 000-0000"
                                value={formData.phone}
                                onChange={handleChange}
                                required
                                className="input-field"
                            />
                        </div>
                    </>
                )}

                <div className="input-group">
                    <label>Email Address</label>
                    <input
                        type="email"
                        name="email"
                        placeholder="name@company.com"
                        value={formData.email}
                        onChange={handleChange}
                        required
                        className="input-field"
                    />
                </div>

                <div className="input-group">
                    <label>Password</label>
                    <input
                        type="password"
                        name="password"
                        placeholder="••••••••"
                        value={formData.password}
                        onChange={handleChange}
                        required
                        className="input-field"
                    />
                </div>

                <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '0.5rem' }}>
                    {isLogin ? 'Sign In' : 'Create Account'}
                </button>
            </form>

            <div style={{ margin: '1.5rem 0', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{ flex: 1, height: '1px', background: 'var(--border)' }}></div>
                <span style={{ color: 'var(--text-dim)', fontSize: '0.75rem', fontWeight: '600' }}>OR CONTINUE WITH</span>
                <div style={{ flex: 1, height: '1px', background: 'var(--border)' }}></div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.5rem' }}>
                <GoogleLogin
                    onSuccess={handleGoogleSuccess}
                    onError={() => setError('Google login failed')}
                    useOneTap
                    theme="filled_blue"
                    shape="pill"
                    width="100%"
                />
            </div>

            <p style={{ textAlign: 'center', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                {isLogin ? "Don't have an account? " : "Already have an account? "}
                <button
                    onClick={() => { setIsLogin(!isLogin); setError('') }}
                    style={{ 
                        background: 'none', 
                        border: 'none', 
                        color: 'var(--primary)', 
                        cursor: 'pointer', 
                        fontWeight: '600',
                        padding: '0',
                        marginLeft: '0.25rem'
                    }}
                >
                    {isLogin ? 'Sign up' : 'Sign in'}
                </button>
            </p>
        </div>
    )
}

export default Auth
