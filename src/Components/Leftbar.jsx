
import React, { useState, useEffect } from 'react'

import {
    LayoutDashboard,
    Folder,
    CheckSquare,
    Kanban,
    CalendarDays,
    BarChart3,
    Users,
    Settings,
    LogOut
} from 'lucide-react'

import { NavLink, useNavigate } from 'react-router-dom'

import ConfirmDialog from './ConfirmDialog'
import { useToast } from './Toast'
import { useAuth } from '../Context/AuthContext'

import './Leftbar.css'

// Convert the saved picture path into a complete image URL
function getProfileImageUrl(picture) {
    if (!picture) return ''

    if (picture.startsWith('http://') || picture.startsWith('https://')) {
        return picture
    }

    const apiUrl = (
        import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
    ).replace(/\/+$/, '')

    const serverUrl = apiUrl.replace(/\/api$/i, '')
    const imagePath = picture.startsWith('/')
        ? picture
        : `/${picture}`

    return `${serverUrl}${imagePath}`
}

function Leftbar() {

    const toast = useToast()
    const navigate = useNavigate()

    const { user, setUser } = useAuth()

    const [showLogout, setShowLogout] = useState(false)
    const [imageError, setImageError] = useState(false)

    // Actual account role
    const isAdmin = user?.role === 'admin'

    // Latest saved profile picture
    const displayPicture =
        user?.profilePicture ||
        localStorage.getItem('projex:profilePicture') ||
        ''

    const profileImageUrl = getProfileImageUrl(displayPicture)

    // Reset image error when picture changes
    useEffect(() => {
        setImageError(false)
    }, [profileImageUrl])

    // Latest profile information
    const userName = user?.name || 'User'
    const userEmail = user?.email || ''

    const userDesignation = user?.designation || (
        isAdmin ? 'Administrator' : 'Team Member'
    )

    // Logout
    const handleLogout = () => {

        localStorage.removeItem('token')
        localStorage.removeItem('projex:name')
        localStorage.removeItem('projex:email')
        localStorage.removeItem('projex:role')
        localStorage.removeItem('projex:profilePicture')

        setUser(null)
        setShowLogout(false)

        toast.success('Logged out successfully!')

        navigate(
            isAdmin ? '/admin/login' : '/login',
            { replace: true }
        )
    }

    return (
        <div className="sidebar">

            <div className="sidebar-logo">

                <h2>ProjeX</h2>
                <p>Manage your workspace</p>

                {/* User Profile */}
                <div className="sidebar-user-profile">

                    <div className="sidebar-user-avatar">

                        {profileImageUrl && !imageError ? (
                            <img
                                src={profileImageUrl}
                                alt="Profile"
                                onError={() => setImageError(true)}
                            />
                        ) : (
                            userName.charAt(0).toUpperCase()
                        )}

                    </div>

                    <div className="sidebar-user-info">

                        <h4>{userName}</h4>

                        {userEmail && (
                            <p className="sidebar-user-email">
                                {userEmail}
                            </p>
                        )}

                        <span>{userDesignation}</span>

                    </div>

                </div>

            </div>

            <div className="sidebar-menu">

                <p className="menu-title">MENU</p>

                <ul>

                    <li>
                        <NavLink to="/" end>
                            <LayoutDashboard size={19} />
                            Dashboard
                        </NavLink>
                    </li>

                    <li>
                        <NavLink to="/projects">
                            <Folder size={19} />
                            Projects
                        </NavLink>
                    </li>

                    <li>
                        <NavLink to="/tasks">
                            <CheckSquare size={19} />
                            Tasks
                        </NavLink>
                    </li>

                    <li>
                        <NavLink to="/kanban">
                            <Kanban size={19} />
                            Kanban Board
                        </NavLink>
                    </li>

                    <li>
                        <NavLink to="/calendar">
                            <CalendarDays size={19} />
                            Calendar
                        </NavLink>
                    </li>

                    <li>
                        <NavLink to="/analytics">
                            <BarChart3 size={19} />
                            Analytics
                        </NavLink>
                    </li>

                    {isAdmin && (
                        <li>
                            <NavLink to="/team">
                                <Users size={19} />
                                Team Members
                            </NavLink>
                        </li>
                    )}

                    <li>
                        <NavLink to="/settings">
                            <Settings size={19} />
                            Settings
                        </NavLink>
                    </li>

                </ul>

            </div>

            <div className="sidebar-bottom">

                <button
                    className="logout-btn"
                    type="button"
                    onClick={() => setShowLogout(true)}
                >
                    <LogOut size={18} />
                    Logout
                </button>

            </div>

            <ConfirmDialog
                open={showLogout}
                title="Log out?"
                message="Are you sure you want to log out of ProjeX?"
                confirmLabel="Log out"
                onConfirm={handleLogout}
                onCancel={() => setShowLogout(false)}
            />

        </div>
    )
}

export default Leftbar
