
import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import {
    Mail,
    ArrowLeft,
    CheckCircle
} from 'lucide-react'

import API from '../config/api'

import './PasswordRecovery.css'

function ForgotPassword() {
    const [email, setEmail] = useState('')
    const [loading, setLoading] = useState(false)
    const [message, setMessage] = useState('')
    const [error, setError] = useState('')

    const handleSubmit = async (e) => {
        e.preventDefault()

        setLoading(true)
        setMessage('')
        setError('')

        try {
            const response = await API.post('/auth/forgot-password', {
                email: email.trim()
            })

            setMessage(response.data.message)

        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Unable to process your request. Please try again.'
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
                    <Mail size={27} />
                </div>

                <div className="recovery-heading">
                    <h2>Forgot Password?</h2>
                    <p>
                        Enter your registered email address.
                        We'll send you a password reset link.
                    </p>
                </div>

                <form onSubmit={handleSubmit}>
                    <label htmlFor="recovery-email">
                        Email Address
                    </label>

                    <input
                        id="recovery-email"
                        type="email"
                        placeholder="Enter your registered email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        autoComplete="email"
                        required
                    />

                    {message && (
                        <div className="recovery-success">
                            <CheckCircle size={18} />
                            <span>{message}</span>
                        </div>
                    )}

                    {error && (
                        <p className="recovery-error">{error}</p>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                    >
                        {loading ? 'Sending...' : 'Send Reset Link'}
                    </button>
                </form>

                <Link to="/login" className="recovery-back">
                    <ArrowLeft size={16} />
                    Back to Login
                </Link>

            </div>
        </div>
    )
}

export default ForgotPassword
