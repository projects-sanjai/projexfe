
import React, { useState } from 'react'
import { Link, useNavigate, useSearchParams, useLocation } from 'react-router-dom'

import {
    UserRound,
    Mail,
    Lock,
    Eye,
    EyeOff,
    CheckCircle2,
    KeyRound,
    ShieldCheck,
    Users,
    Copy,
    Check
} from 'lucide-react'

import API from '../config/api'
import { useToast } from '../Components/Toast'

import './Login.css'
import './Signup.css'

function Signup() {
   const navigate = useNavigate()
const toast = useToast()
const [searchParams] = useSearchParams()
const location = useLocation()

const googleEmail = location.state?.googleEmail || ''
const googleName = location.state?.googleName || ''

    const invitationToken = searchParams.get('invitationToken') || ''
    const invitationEmail = searchParams.get('email') || ''

    const [accountType, setAccountType] = useState('user')

   const [name, setName] = useState(googleName)
const [email, setEmail] = useState(
    invitationEmail || googleEmail
)
    const [workspaceName, setWorkspaceName] = useState('')
    const [workspaceCode, setWorkspaceCode] = useState('')

    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')

    const [showPassword, setShowPassword] = useState(false)
    const [loading, setLoading] = useState(false)

    const [verificationSent, setVerificationSent] = useState(false)
    const [registeredEmail, setRegisteredEmail] = useState('')
    const [registeredAccountType, setRegisteredAccountType] = useState('user')

    const [createdWorkspace, setCreatedWorkspace] = useState(null)
    const [copied, setCopied] = useState(false)

    const isAdminSignup = accountType === 'admin'

    const handleSignup = async (e) => {
        e.preventDefault()

        if (!name.trim() || !email.trim()) {
            toast.error('Please complete all required fields.')
            return
        }

        if (password.length < 8) {
            toast.error('Password must contain at least 8 characters.')
            return
        }

        if (password !== confirmPassword) {
            toast.error('Passwords do not match.')
            return
        }

        if (isAdminSignup && !workspaceName.trim()) {
            toast.error('Please enter your workspace name.')
            return
        }

        if (
            !isAdminSignup &&
            !invitationToken &&
            !workspaceCode.trim()
        ) {
            toast.error('Please enter your workspace invitation code.')
            return
        }

        try {
            setLoading(true)

            const normalizedEmail = email.trim().toLowerCase()

            if (isAdminSignup) {
                const response = await API.post('/auth/register-admin', {
                    name: name.trim(),
                    email: normalizedEmail,
                    password,
                    workspaceName: workspaceName.trim()
                })

                setCreatedWorkspace(response.data.workspace || null)
                setRegisteredAccountType('admin')
                setRegisteredEmail(normalizedEmail)
                setVerificationSent(true)

                toast.success(
                    response.data.message ||
                    'Admin account created. Please verify your email.'
                )
            } else {
                const signupData = {
                    name: name.trim(),
                    email: normalizedEmail,
                    password
                }

                if (invitationToken) {
                    signupData.invitationToken = invitationToken
                } else {
                    signupData.workspaceCode = workspaceCode
                        .trim()
                        .toUpperCase()
                }

                const response = await API.post(
                    '/auth/register',
                    signupData
                )

                setRegisteredAccountType('user')
                setRegisteredEmail(normalizedEmail)
                setVerificationSent(true)

                toast.success(
                    response.data?.message ||
                    'Account created. Please verify your email.'
                )
            }
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                error.message ||
                'Signup failed. Please try again.'
            )
        } finally {
            setLoading(false)
        }
    }

    const handleResendVerification = async () => {
        const targetEmail = (
            registeredEmail || email
        ).trim().toLowerCase()

        if (!targetEmail) {
            toast.error('Please enter your email address.')
            return
        }

        try {
            setLoading(true)

            const response = await API.post(
                '/auth/resend-verification',
                {
                    email: targetEmail
                }
            )

            setRegisteredEmail(targetEmail)

            toast.success(
                response.data?.message ||
                'Verification email sent. Please check your inbox.'
            )
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                'Unable to resend verification email. Please try again.'
            )
        } finally {
            setLoading(false)
        }
    }

    const copyWorkspaceCode = async () => {
        if (!createdWorkspace?.inviteCode) {
            return
        }

        try {
            await navigator.clipboard.writeText(
                createdWorkspace.inviteCode
            )

            setCopied(true)
            toast.success('Workspace code copied!')
        } catch {
            toast.error('Unable to copy the workspace code.')
        }
    }

    if (verificationSent) {
        return (
            <div className="auth-page">
                <div className="auth-card">

                    <div className="auth-logo">
                        <h1>Proje<span>X</span></h1>
                        <p>Project Management System</p>
                    </div>

                    <div className="signup-success">

                        <CheckCircle2
                            size={62}
                            color="#16A34A"
                        />

                        <h2>Check Your Email!</h2>

                        <p>
                            Your {registeredAccountType === 'admin'
                                ? 'Admin account and workspace'
                                : 'Team Member account'
                            } have been created successfully.
                        </p>

                        <strong className="signup-registered-email">
                            {registeredEmail}
                        </strong>

                        <p>
                            Open the verification email and click the link
                            to activate your account before logging in.
                        </p>

                        <small>
                            The verification link expires after 24 hours.
                            Check your spam folder if necessary.
                        </small>

                        {registeredAccountType === 'admin' &&
                            createdWorkspace?.inviteCode && (
                                <div className="signup-workspace-result">

                                    <span>YOUR WORKSPACE</span>

                                    <h3>
                                        {createdWorkspace.name}
                                    </h3>

                                    <p>
                                        After verifying your email, you can
                                        log in and share this code with your
                                        Team Members.
                                    </p>

                                    <div className="signup-workspace-code">
                                        <strong>
                                            {createdWorkspace.inviteCode}
                                        </strong>

                                        <button
                                            type="button"
                                            onClick={copyWorkspaceCode}
                                        >
                                            {copied
                                                ? <Check size={17} />
                                                : <Copy size={17} />
                                            }

                                            {copied ? 'Copied' : 'Copy'}
                                        </button>
                                    </div>

                                </div>
                            )
                        }

                        <button
                            type="button"
                            className="auth-submit-btn"
                            onClick={handleResendVerification}
                            disabled={loading}
                        >
                            {loading
                                ? 'Sending...'
                                : 'Resend Verification Email'
                            }
                        </button>

                        <p className="auth-switch">
                            Already verified? <Link to="/login">Login</Link>
                        </p>

                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="auth-page">
            <div className="auth-card signup-card">

                <div className="auth-logo">
                    <h1>Proje<span>X</span></h1>
                    <p>Project Management System</p>
                </div>

                <div className="auth-heading">
                    <h2>Create Your Account</h2>
                    <p>Choose how you want to get started with ProjeX.</p>
                </div>

                <div className="signup-account-options">

                    <button
                        type="button"
                        className={`signup-account-option ${
                            isAdminSignup ? 'active' : ''
                        }`}
                        onClick={() => {
                            if (!invitationToken) {
                                setAccountType('admin')
                            }
                        }}
                        disabled={Boolean(invitationToken)}
                    >
                        <ShieldCheck size={23} />

                        <strong>Create a Workspace</strong>

                        <span>Register as an Admin</span>
                    </button>

                    <button
                        type="button"
                        className={`signup-account-option ${
                            !isAdminSignup ? 'active' : ''
                        }`}
                        onClick={() => setAccountType('user')}
                    >
                        <Users size={23} />

                        <strong>Join a Workspace</strong>

                        <span>Register as a Team Member</span>
                    </button>

                </div>

                {invitationToken && (
                    <div className="signup-info">
                        <strong>Workspace Invitation</strong>
                        <p>
                            You have been invited to join a workspace.
                            Complete your details to create your Team Member
                            account.
                        </p>
                    </div>
                )}

                {!invitationToken && !isAdminSignup && (
                    <div className="signup-info">
                        <strong>Join an Existing Workspace</strong>
                        <p>
                            Ask your workspace Admin for the invitation code.
                        </p>
                    </div>
                )}

                {isAdminSignup && (
                    <div className="signup-info">
                        <strong>Create Your Own Workspace</strong>
                        <p>
                            You will become the Admin of the new workspace.
                            Team Members can join using your workspace code.
                        </p>
                    </div>
                )}

                <form onSubmit={handleSignup}>

                    <div className="auth-input-group">
                        <label>Full Name</label>

                        <div className="auth-input">
                            <UserRound size={18} />

                            <input
                                type="text"
                                placeholder="Enter your full name"
                                value={name}
                                onChange={e => setName(e.target.value)}
                                required
                            />
                        </div>
                    </div>

                    <div className="auth-input-group">
                        <label>Email Address</label>

                        <div className="auth-input">
                            <Mail size={18} />

                            <input
                                type="email"
                                placeholder="Enter your email"
                                value={email}
                                onChange={e => setEmail(e.target.value)}
                                required
                            />
                        </div>
                    </div>

                    {isAdminSignup && (
                        <div className="auth-input-group">
                            <label>Workspace Name</label>

                            <div className="auth-input">
                                <ShieldCheck size={18} />

                                <input
                                    type="text"
                                    placeholder="Enter your company or workspace name"
                                    value={workspaceName}
                                    onChange={e =>
                                        setWorkspaceName(e.target.value)
                                    }
                                    required
                                />
                            </div>
                        </div>
                    )}

                    {!isAdminSignup && !invitationToken && (
                        <div className="auth-input-group">
                            <label>Workspace Invitation Code</label>

                            <div className="auth-input">
                                <KeyRound size={18} />

                                <input
                                    type="text"
                                    placeholder="Enter workspace code"
                                    value={workspaceCode}
                                    onChange={e =>
                                        setWorkspaceCode(
                                            e.target.value.toUpperCase()
                                        )
                                    }
                                    required
                                />
                            </div>
                        </div>
                    )}

                    <div className="auth-input-group">
                        <label>Password</label>

                        <div className="auth-input">
                            <Lock size={18} />

                            <input
                                type={showPassword ? 'text' : 'password'}
                                placeholder="Create a password"
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                minLength={8}
                                required
                            />

                            <button
                                type="button"
                                className="auth-password-toggle"
                                onClick={() =>
                                    setShowPassword(prev => !prev)
                                }
                                aria-label={
                                    showPassword
                                        ? 'Hide password'
                                        : 'Show password'
                                }
                            >
                                {showPassword
                                    ? <EyeOff size={18} />
                                    : <Eye size={18} />
                                }
                            </button>
                        </div>

                        <small className="auth-hint">
                            At least 8 characters.
                        </small>
                    </div>

                    <div className="auth-input-group">
                        <label>Confirm Password</label>

                        <div className="auth-input">
                            <Lock size={18} />

                            <input
                                type="password"
                                placeholder="Confirm your password"
                                value={confirmPassword}
                                onChange={e =>
                                    setConfirmPassword(e.target.value)
                                }
                                required
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        className="auth-submit-btn"
                        disabled={loading}
                    >
                        {loading
                            ? 'Creating Account...'
                            : isAdminSignup
                                ? 'Create Admin Account'
                                : 'Join Workspace'
                        }
                    </button>

                </form>

                <p className="auth-switch">
                    Already have an account? <Link to="/login">Login</Link>
                </p>

            </div>
        </div>
    )
}

export default Signup
