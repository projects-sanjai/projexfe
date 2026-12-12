
import React, { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CheckCircle2, XCircle, LoaderCircle } from 'lucide-react'

import API from '../config/api'

function VerifyEmail() {
    const { token } = useParams()

    const [status, setStatus] = useState('loading')
    const [message, setMessage] = useState('Verifying your email address...')

    // Prevent duplicate verification requests in React StrictMode
    const requestStarted = useRef(false)

    useEffect(() => {
        if (!token || requestStarted.current) return

        requestStarted.current = true

        const verifyEmail = async () => {
            try {
                const response = await API.post(
                    `/auth/verify-email/${token}`
                )

                setMessage(
                    response.data?.message ||
                    'Your email has been verified successfully.'
                )

                setStatus('success')

            } catch (error) {
                setMessage(
                    error.response?.data?.message ||
                    'Unable to verify your email. Please try again.'
                )

                setStatus('error')
            }
        }

        verifyEmail()
    }, [token])

    return (
        <div
            style={{
                minHeight: '100vh',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '20px',
                background: '#fafaf9'
            }}
        >
            <div
                style={{
                    width: '100%',
                    maxWidth: '430px',
                    padding: '35px',
                    background: '#ffffff',
                    borderRadius: '14px',
                    textAlign: 'center',
                    boxShadow: '0 4px 20px rgba(0,0,0,0.07)'
                }}
            >
                <h2
                    style={{
                        color: '#EA580C',
                        marginBottom: '25px'
                    }}
                >
                    ProjeX
                </h2>

                {status === 'loading' && (
                    <>
                        <LoaderCircle
                            size={48}
                            color="#EA580C"
                            style={{
                                animation: 'spin 1s linear infinite'
                            }}
                        />

                        <h3>Verifying your email</h3>
                    </>
                )}

                {status === 'success' && (
                    <>
                        <CheckCircle2
                            size={55}
                            color="#16A34A"
                        />

                        <h3>Email Verified!</h3>
                    </>
                )}

                {status === 'error' && (
                    <>
                        <XCircle
                            size={55}
                            color="#DC2626"
                        />

                        <h3>Verification Failed</h3>
                    </>
                )}

                <p
                    style={{
                        color: '#57534e',
                        lineHeight: '1.6',
                        marginTop: '15px'
                    }}
                >
                    {message}
                </p>

                {status !== 'loading' && (
                    <Link
                        to="/login"
                        style={{
                            display: 'inline-block',
                            marginTop: '20px',
                            padding: '12px 25px',
                            background: '#EA580C',
                            color: '#ffffff',
                            textDecoration: 'none',
                            borderRadius: '8px',
                            fontWeight: '600'
                        }}
                    >
                        Go to Login
                    </Link>
                )}
            </div>
        </div>
    )
}

export default VerifyEmail
