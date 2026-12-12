
import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, ShieldCheck, Copy, Check } from 'lucide-react'

import API from '../config/api'
import { useToast } from '../Components/Toast'

import './Login.css'
import './AdminRegister.css'

function AdminRegister() {
    const navigate = useNavigate()
    const toast = useToast()

    const [name, setName] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [workspaceName, setWorkspaceName] = useState('')

    const [showPassword, setShowPassword] = useState(false)
    const [loading, setLoading] = useState(false)

    const [error, setError] = useState('')
    const [createdWorkspace, setCreatedWorkspace] = useState(null)
    const [copied, setCopied] = useState(false)

    const handleRegister = async (e) => {
        e.preventDefault()
        setError('')

        if (
            !name.trim() ||
            !email.trim() ||
            !password ||
            !workspaceName.trim()
        ) {
            setError('Please complete all fields.')
            return
        }

        if (password.length < 8) {
            setError('Password must contain at least 8 characters.')
            return
        }

        try {
            setLoading(true)

            const response = await API.post('/auth/register-admin', {
                name: name.trim(),
                email: email.trim(),
                password,
                workspaceName: workspaceName.trim()
            })

            if (!response.data.workspace?.inviteCode) {
                throw new Error('Workspace was created, but its code was not returned.')
            }

            setCreatedWorkspace(response.data.workspace)

            toast.success('Your workspace was created successfully!')

        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                'Unable to create your workspace. Please try again.'
            )
        } finally {
            setLoading(false)
        }
    }

    const copyWorkspaceCode = async () => {
        try {
            await navigator.clipboard.writeText(
                createdWorkspace.inviteCode
            )

            setCopied(true)
            toast.success('Workspace code copied!')

        } catch {
            toast.error?.('Unable to copy the workspace code.')
        }
    }

    if (createdWorkspace) {
        return (
            <div className="login-page">
                <div className="login-card admin-register-success">

                    <div className="login-header">
                        <div className="login-icon">
                            <ShieldCheck size={30} />
                        </div>

                        <h1>Workspace Created!</h1>

                        <p>
                            Your ProjeX workspace is ready.
                            You can now invite your team members.
                        </p>
                    </div>

                    <div className="created-workspace-details">
                        <span className="workspace-success-label">
                            YOUR WORKSPACE
                        </span>

                        <h2>{createdWorkspace.name}</h2>

                        <p>
                            Share this code with people who want
                            to join your workspace.
                        </p>

                        <div className="created-workspace-code">
                            <strong>
                                {createdWorkspace.inviteCode}
                            </strong>

                            <button
                                type="button"
                                onClick={copyWorkspaceCode}
                                aria-label="Copy workspace code"
                            >
                                {copied
                                    ? <Check size={18} />
                                    : <Copy size={18} />
                                }

                                {copied ? 'Copied' : 'Copy'}
                            </button>
                        </div>

                        <p className="workspace-code-note">
                            Anyone using this code can register
                            as a normal User in your workspace.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="login-button"
                        onClick={() => navigate('/admin/login')}
                    >
                        Continue to Admin Login
                    </button>

                    <div className="login-footer">
                        <p>
                            Keep your workspace code private
                            and share it only with your team.
                        </p>
                    </div>

                </div>
            </div>
        )
    }

    return (
        <div className="login-page">
            <div className="login-card">

                <div className="login-header">
                    <div className="login-icon">
                        <ShieldCheck size={30} />
                    </div>

                    <h1>Create Your Workspace</h1>

                    <p>
                        Register as an Admin and start managing
                        your own ProjeX workspace.
                    </p>
                </div>

                <form onSubmit={handleRegister}>

                    <div className="login-input-group">
                        <label htmlFor="admin-register-name">
                            Admin Name
                        </label>

                        <input
                            id="admin-register-name"
                            type="text"
                            placeholder="Enter your name"
                            value={name}
                            onChange={(e) => {
                                setName(e.target.value)
                                setError('')
                            }}
                            required
                        />
                    </div>

                    <div className="login-input-group">
                        <label htmlFor="admin-register-email">
                            Email Address
                        </label>

                        <input
                            id="admin-register-email"
                            type="email"
                            placeholder="Enter your email"
                            value={email}
                            onChange={(e) => {
                                setEmail(e.target.value)
                                setError('')
                            }}
                            required
                        />
                    </div>

                    <div className="login-input-group">
                        <label htmlFor="admin-register-workspace">
                            Workspace Name
                        </label>

                        <input
                            id="admin-register-workspace"
                            type="text"
                            placeholder="Enter your company or workspace name"
                            value={workspaceName}
                            onChange={(e) => {
                                setWorkspaceName(e.target.value)
                                setError('')
                            }}
                            required
                        />
                    </div>

                    <div className="login-input-group">
                        <label htmlFor="admin-register-password">
                            Password
                        </label>

                        <div className="password-input">
                            <input
                                id="admin-register-password"
                                type={showPassword ? 'text' : 'password'}
                                placeholder="Create a password (minimum 8 characters)"
                                value={password}
                                onChange={(e) => {
                                    setPassword(e.target.value)
                                    setError('')
                                }}
                                minLength={8}
                                required
                            />

                            <button
                                type="button"
                                className="password-toggle"
                                onClick={() => setShowPassword(prev => !prev)}
                                aria-label={
                                    showPassword ? 'Hide password' : 'Show password'
                                }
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
                        disabled={loading}
                    >
                        {loading
                            ? 'Creating Workspace...'
                            : 'Create Admin Account'
                        }
                    </button>

                </form>

                <div className="login-footer">
                    <p>
                        Already have an Admin account?{' '}
                        <Link to="/admin/login">Admin Login</Link>
                    </p>

                    <p>
                        Joining an existing workspace?{' '}
                        <Link to="/signup">Join as User</Link>
                    </p>
                </div>

            </div>
        </div>
    )
}

export default AdminRegister
