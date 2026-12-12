
import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Eye, EyeOff, ShieldCheck } from 'lucide-react'
import { signInWithPopup } from 'firebase/auth'

import API from '../config/api'
import { auth, googleProvider } from '../config/firebase'
import { useAuth } from '../Context/AuthContext'
import { useToast } from '../Components/Toast'

import './Login.css'
import './AdminLogin.css'

function AdminLogin() {
    const navigate = useNavigate()
    const { setUser } = useAuth()
    const toast = useToast()

    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)
    const [googleLoading, setGoogleLoading] = useState(false)

    // Save admin login details
    function saveLogin(response) {
        const { token, user } = response.data

        localStorage.setItem('token', token)
        localStorage.setItem('projex:name', user.name)
        localStorage.setItem('projex:email', user.email)
        localStorage.setItem('projex:role', user.role)

        setUser(user)
    }

    // Normal admin login
    const handleLogin = async (e) => {
        e.preventDefault()

        setError('')

        if (!email.trim() || !password) {
            setError('Please enter your email and password.')
            return
        }

        try {
            setLoading(true)

            const response = await API.post('/auth/login', { 
                email: email.trim(),
                password
            })

            if (!response.data.token || response.data.user?.role !== 'admin') {
                setError('Invalid admin login response.')
                return
            }

            saveLogin(response)

            toast.success('Admin login successful!')
            navigate('/', { replace: true })

        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Unable to log in. Please try again.'
            )
        } finally {
            setLoading(false)
        }
    }

    // Admin Google login
    const handleGoogleLogin = async () => {
        setError('')

        try {
            setGoogleLoading(true)

            const result = await signInWithPopup(auth, googleProvider)

            const idToken = await result.user.getIdToken()

            const response = await API.post('/auth/admin/google', {
                idToken
            })

            if (!response.data.token || response.data.user?.role !== 'admin') {
                throw new Error('Invalid admin login response.')
            }

            saveLogin(response)

            toast.success('Admin Google login successful!')
            navigate('/', { replace: true })

        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                'Google admin login failed. Please try again.'
            )
        } finally {
            setGoogleLoading(false)
        }
    }

    return (
        <div className="login-page">
            <div className="login-card">

                <div className="login-header">
                    <div className="login-icon">
                        <ShieldCheck size={30} />
                    </div>

                    <h1>ProjeX Admin</h1>
                    <p>Sign in to manage your workspace.</p>
                </div>

                <form onSubmit={handleLogin}>

                    <div className="login-input-group">
                        <label htmlFor="admin-email">Admin Email</label>

                        <input
                            id="admin-email"
                            type="email"
                            placeholder="Enter admin email"
                            value={email}
                            onChange={(e) => {
                                setEmail(e.target.value)
                                setError('')
                            }}
                            required
                        />
                    </div>

                    <div className="login-input-group">
                        <label htmlFor="admin-password">Password</label>

                        <div className="password-input">
                            <input
                                id="admin-password"
                                type={showPassword ? 'text' : 'password'}
                                placeholder="Enter password"
                                value={password}
                                onChange={(e) => {
                                    setPassword(e.target.value)
                                    setError('')
                                }}
                                required
                            />

                            <button
                                type="button"
                                className="password-toggle"
                                onClick={() => setShowPassword(prev => !prev)}
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                            >
                                {showPassword
                                    ? <EyeOff size={18} />
                                    : <Eye size={18} />
                                }
                            </button>
                        </div>
                    </div>

                    {error && (
                        <p className="login-error">{error}</p>
                    )}

                    <button
                        type="submit"
                        className="login-button"
                        disabled={loading || googleLoading}
                    >
                        {loading ? 'Logging in...' : 'Admin Login'}
                    </button>

                </form>

                <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    margin: '20px 0',
                    color: '#999',
                    fontSize: '13px'
                }}>
                    <span style={{ flex: 1, height: '1px', background: '#ddd' }} />
                    OR
                    <span style={{ flex: 1, height: '1px', background: '#ddd' }} />
                </div>

                <button
                    type="button"
                    onClick={handleGoogleLogin}
                    disabled={loading || googleLoading}
                    style={{
                        width: '100%',
                        padding: '12px',
                        border: '1px solid #ddd',
                        borderRadius: '8px',
                        background: '#fff',
                        color: '#333',
                        fontSize: '14px',
                        fontWeight: '600',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '10px'
                    }}
                >
                    <span style={{
                        fontSize: '19px',
                        fontWeight: 'bold',
                        color: '#4285F4'
                    }}>
                        G
                    </span>

                    {googleLoading
                        ? 'Connecting to Google...'
                        : 'Continue with Google'
                    }
                </button>

                <div className="login-footer">
    <p>
        Not an admin? <Link to="/login">User Login</Link>
    </p>

    <p>
        Don't have a workspace?{' '}
        <Link to="/admin/register">Create a Workspace</Link>
    </p>
</div>

            </div>
        </div>
    )
}

export default AdminLogin
