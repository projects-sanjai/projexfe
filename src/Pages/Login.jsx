
import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Lock, Mail, Eye, EyeOff } from 'lucide-react'
import { signInWithPopup } from 'firebase/auth'

import API from '../config/api'
import { auth, googleProvider } from '../config/firebase'
import { useToast } from '../Components/Toast'
import { useAuth } from '../Context/AuthContext'

import './Login.css'

function Login() {
    const navigate = useNavigate()
    const toast = useToast()
    const { setUser } = useAuth()

    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [loading, setLoading] = useState(false)
    const [googleLoading, setGoogleLoading] = useState(false)

    // Save login details for either account type
    function saveLogin(response) {
        const account = response.data.user || response.data.admin

        if (!response.data.token || !account) {
            throw new Error('Invalid login response.')
        }

        const user = {
            ...account,
            role: account.role || (
                response.data.admin ? 'admin' : 'user'
            )
        }

        localStorage.setItem('token', response.data.token)
        localStorage.setItem('projex:name', user.name || '')
        localStorage.setItem('projex:email', user.email || '')
        localStorage.setItem('projex:role', user.role)
        localStorage.setItem(
            'projex:profilePicture',
            user.profilePicture || ''
        )

        setUser(user)

        return user
    }

    // Common Admin and Team Member email/password login
    const handleLogin = async (e) => {
        e.preventDefault()

        try {
            setLoading(true)

            const response = await API.post('/auth/login', {
                email: email.trim(),
                password
            })

            const account = response.data.user || response.data.admin

            if (
                !response.data.token ||
                !['admin', 'user'].includes(account?.role)
            ) {
                throw new Error('Invalid login response.')
            }

            const user = saveLogin(response)

            toast.success(
                user.role === 'admin'
                    ? 'Admin login successful!'
                    : 'Login successful!'
            )

            navigate('/', { replace: true })

        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                error.message ||
                'Invalid email or password.'
            )
        } finally {
            setLoading(false)
        }
    }

  
const handleGoogleLogin = async () => {
    try {
        setGoogleLoading(true)

        const result = await signInWithPopup(auth, googleProvider)
        const idToken = await result.user.getIdToken()

        let response

        try {
            response = await API.post('/auth/google', { idToken })
        } catch (error) {

            // New Gmail: redirect to Signup
            if (error.response?.data?.code === 'ACCOUNT_NOT_FOUND') {
                navigate('/signup', {
                    replace: true,
                    state: {
                        googleEmail: result.user.email,
                        googleName: result.user.displayName
                    }
                })

                return
            }

            throw error
        }

        const user = saveLogin(response)

        if (!['admin', 'user'].includes(user.role)) {
            throw new Error('Invalid Google login response.')
        }

        toast.success('Google login successful!')

        navigate('/', { replace: true })

    } catch (error) {
        toast.error(
            error.response?.data?.message ||
            error.message ||
            'Google login failed. Please try again.'
        )
    } finally {
        setGoogleLoading(false)
    }
}


    return (
        <div className="auth-page">
            <div className="auth-card">

                <div className="auth-logo">
                    <h1>Proje<span>X</span></h1>
                    <p>Project Management System</p>
                </div>

                <div className="auth-heading">
                    <h2>Welcome Back!</h2>
                    <p>Log in to continue managing your projects.</p>
                </div>

                <form onSubmit={handleLogin}>

                    <div className="auth-input-group">
                        <label>Email Address</label>

                        <div className="auth-input">
                            <Mail size={18} />

                            <input
                                type="email"
                                placeholder="Enter your email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </div>
                    </div>

                    <div className="auth-input-group">
                        <label>Password</label>

                        <div className="auth-input">
                            <Lock size={18} />

                            <input
                                type={showPassword ? 'text' : 'password'}
                                placeholder="Enter your password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                            />

                            <button
                                type="button"
                                className="auth-password-toggle"
                                onClick={() => setShowPassword(prev => !prev)}
                            >
                                {showPassword
                                    ? <EyeOff size={18} />
                                    : <Eye size={18} />
                                }
                            </button>
                        </div>
                    </div>

                    <button
                        type="submit"
                        className="auth-submit-btn"
                        disabled={loading || googleLoading}
                    >
                        {loading ? 'Logging in...' : 'Login'}
                    </button>

                </form>

                <p style={{
                    textAlign: 'right',
                    marginTop: '12px',
                    fontSize: '13px'
                }}>
                    <Link
                        to="/forgot-password"
                        style={{
                            color: '#EA580C',
                            fontWeight: '600',
                            textDecoration: 'none'
                        }}
                    >
                        Forgot Password?
                    </Link>
                </p>

                <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    margin: '20px 0',
                    color: '#999',
                    fontSize: '13px'
                }}>
                    <span style={{
                        flex: 1,
                        height: '1px',
                        background: '#ddd'
                    }} />
                    OR
                    <span style={{
                        flex: 1,
                        height: '1px',
                        background: '#ddd'
                    }} />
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

                <p className="auth-switch">
                    Don't have an account?{' '}
                    <Link to="/signup">Create Account</Link>
                </p>

            </div>
        </div>
    )
}

export default Login
