
import React, { useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import {
    Lock,
    Eye,
    EyeOff,
    ArrowLeft,
    CheckCircle
} from 'lucide-react'

import API from '../config/api'

import './PasswordRecovery.css'

function ResetPassword() {
    const { token } = useParams()
    const navigate = useNavigate()

    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')

    const [showPassword, setShowPassword] = useState(false)
    const [showConfirmPassword, setShowConfirmPassword] = useState(false)

    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState(false)

    const handleSubmit = async (e) => {
        e.preventDefault()

        setError('')

        if (!token) {
            setError('Invalid password reset link.')
            return
        }

        if (password.length < 8) {
            setError('Password must contain at least 8 characters.')
            return
        }

        if (password !== confirmPassword) {
            setError('Passwords do not match.')
            return
        }

        try {
            setLoading(true)

            await API.post(
                `/auth/reset-password/${token}`,
                { password }
            )

            setSuccess(true)

            setTimeout(() => {
                navigate('/login', { replace: true })
            }, 2500)

        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Unable to reset password. Please try again.'
            )
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="recovery-page">
            <div className="recovery-card">

                <div className="recovery-logo">
                    <h1>Proje<span>X</span></h1>
                    <p>Project Management System</p>
                </div>

                <div className="recovery-icon">
                    <Lock size={27} />
                </div>

                <div className="recovery-heading">
                    <h2>Reset Password</h2>
                    <p>Create a new password for your account.</p>
                </div>

                {success ? (
                    <div className="recovery-success recovery-success-large">
                        <CheckCircle size={22} />
                        <span>
                            Password reset successful!
                            Redirecting you to login...
                        </span>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit}>

                        <label htmlFor="new-password">
                            New Password
                        </label>

                        <div className="recovery-password">
                            <input
                                id="new-password"
                                type={showPassword ? 'text' : 'password'}
                                placeholder="Enter new password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                autoComplete="new-password"
                                minLength={8}
                                required
                            />

                            <button
                                type="button"
                                onClick={() => setShowPassword(prev => !prev)}
                                aria-label="Toggle password visibility"
                            >
                                {showPassword
                                    ? <EyeOff size={18} />
                                    : <Eye size={18} />
                                }
                            </button>
                        </div>

                        <label htmlFor="confirm-password">
                            Confirm New Password
                        </label>

                        <div className="recovery-password">
                            <input
                                id="confirm-password"
                                type={showConfirmPassword ? 'text' : 'password'}
                                placeholder="Confirm new password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                autoComplete="new-password"
                                minLength={8}
                                required
                            />

                            <button
                                type="button"
                                onClick={() => setShowConfirmPassword(prev => !prev)}
                                aria-label="Toggle confirm password visibility"
                            >
                                {showConfirmPassword
                                    ? <EyeOff size={18} />
                                    : <Eye size={18} />
                                }
                            </button>
                        </div>

                        {error && (
                            <p className="recovery-error">{error}</p>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                        >
                            {loading ? 'Updating Password...' : 'Reset Password'}
                        </button>

                    </form>
                )}

                {!success && (
                    <Link to="/login" className="recovery-back">
                        <ArrowLeft size={16} />
                        Back to Login
                    </Link>
                )}

            </div>
        </div>
    )
}

export default ResetPassword
