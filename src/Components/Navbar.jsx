
import React, { useState, useEffect } from 'react'
import './Navbar.css'
import { useLocation, useNavigate } from 'react-router-dom'
import API from '../config/api'
import { useAuth } from '../Context/AuthContext'

const DEFAULT_PREFS = {
    task: true,
    project: true,
    deadlineReminders: true
}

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

function Navbar({
    name,
    role,
    profilePicture,
    notificationPrefs = DEFAULT_PREFS
}) {
    const location = useLocation()
    const navigate = useNavigate()
    const { user } = useAuth()

    const displayName = user?.name || name || 'User'
    const displayEmail = user?.email || ''

    const displayRole = user?.designation || (
        user?.role === 'admin'
            ? 'Administrator'
            : 'Team Member'
    )

    const displayPicture =
        user?.profilePicture ||
        localStorage.getItem('projex:profilePicture') ||
        profilePicture ||
        ''

    const profileImageUrl = getProfileImageUrl(displayPicture)

    const [showNotifications, setShowNotifications] = useState(false)
    const [notifications, setNotifications] = useState([])
    const [loadingNotifications, setLoadingNotifications] = useState(false)
    const [activePrefs, setActivePrefs] = useState(notificationPrefs)
    const [imageError, setImageError] = useState(false)

    // Reset image error when a new profile picture is selected
    useEffect(() => {
        setImageError(false)
    }, [profileImageUrl])

    // Load notifications and saved preferences
    useEffect(() => {
        let active = true

        const fetchData = async () => {
            const results = await Promise.allSettled([
                API.get('/notifications'),
                API.get('/settings')
            ])

            if (!active) return

            const [notificationResult, settingsResult] = results

            if (notificationResult.status === 'fulfilled') {
                setNotifications(
                    notificationResult.value.data || []
                )
            } else {
                console.error(
                    'NOTIFICATIONS API ERROR:',
                    notificationResult.reason.response?.status,
                    notificationResult.reason.response?.data
                )
            }

            if (settingsResult.status === 'fulfilled') {
                const saved =
                    settingsResult.value.data?.notifications || {}

                setActivePrefs({
                    task: saved.taskUpdates ?? true,
                    project: saved.projectUpdates ?? true,
                    deadlineReminders:
                        saved.deadlineReminders ?? true
                })
            } else {
                console.error(
                    'SETTINGS API ERROR:',
                    settingsResult.reason.response?.status,
                    settingsResult.reason.response?.data
                )

                setActivePrefs(notificationPrefs)
            }

            setLoadingNotifications(false)
        }

        setLoadingNotifications(true)
        fetchData()

        // Refresh notifications every 5 seconds
        const interval = setInterval(fetchData, 5000)

        return () => {
            active = false
            clearInterval(interval)
        }
    }, [location.pathname])

    // Apply notification preferences
    const visibleNotifications = notifications.filter(item => {
        const isDeadlineNotification =
            item.title?.includes('Deadline Reminder') ||
            item.title?.includes('Overdue Alert')

        if (isDeadlineNotification) {
            return activePrefs.deadlineReminders !== false
        }

        return activePrefs[item.type] !== false
    })

    const unreadCount = visibleNotifications.filter(
        item => !item.isRead
    ).length

    // Format notification time
    const formatTime = (date) => {
        if (!date) return ''

        const difference = Date.now() - new Date(date).getTime()
        const minutes = Math.floor(difference / 60000)

        if (minutes < 1) return 'Just now'
        if (minutes < 60) return `${minutes} minutes ago`

        const hours = Math.floor(minutes / 60)

        if (hours < 24) return `${hours} hours ago`

        const days = Math.floor(hours / 24)

        if (days < 7) return `${days} days ago`

        return new Date(date).toLocaleDateString()
    }

    // Mark one notification as read
    const markAsRead = async (id) => {
        const selected = notifications.find(
            item => item._id === id
        )

        if (!selected || selected.isRead) return

        try {
            await API.patch(`/notifications/${id}/read`)

            setNotifications(prev =>
                prev.map(item =>
                    item._id === id
                        ? { ...item, isRead: true }
                        : item
                )
            )
        } catch (error) {
            console.error('Mark notification error:', error)
        }
    }

    // Handle notification click
    const handleNotificationClick = async (item) => {
        await markAsRead(item._id)

        if (
            item.title === 'New Project Document Added' &&
            item.relatedProject
        ) {
            setShowNotifications(false)
            navigate(`/projects/${item.relatedProject}`)
        }
    }

    // Mark all notifications as read
    const markAllAsRead = async () => {
        try {
            await API.patch('/notifications/read-all')

            setNotifications(prev =>
                prev.map(item => ({
                    ...item,
                    isRead: true
                }))
            )
        } catch (error) {
            console.error('Mark all notifications error:', error)
        }
    }

    // Clear all notifications
    const clearNotifications = async () => {
        try {
            await API.delete('/notifications')
            setNotifications([])
        } catch (error) {
            console.error('Clear notifications error:', error)
        }
    }

    const firstName = displayName.trim().split(' ')[0] || 'there'

    const initial = displayName.trim()
        ? displayName.trim().charAt(0).toUpperCase()
        : 'U'

    return (
        <div className="navbar">

            <div className="navbar-title">
                <span className="navbar-eyebrow">
                    PROJEX WORKSPACE
                </span>

                <h2>
                    Welcome back, {firstName}!
                    <span className="welcome-emoji"> 👋</span>
                </h2>

                <p>
                    Here's what's happening in your workspace today.
                </p>
            </div>

            <div className="navbar-right">

                {/* Notifications */}
                <div className="notification-container">

                    <button
                        className="notification-btn"
                        type="button"
                        aria-label="Notifications"
                        aria-expanded={showNotifications}
                        onClick={() => {
                            setShowNotifications(prev => !prev)

                            API.get('/notifications')
                                .then(response =>
                                    setNotifications(response.data || [])
                                )
                                .catch(error =>
                                    console.error(
                                        'Notification refresh error:',
                                        error
                                    )
                                )
                        }}
                    >
                        🔔

                        {unreadCount > 0 && (
                            <span className="notification-count">
                                {unreadCount}
                            </span>
                        )}
                    </button>

                    {showNotifications && (
                        <div className="notification-dropdown">

                            <div className="notification-header">
                                <h3>Notifications</h3>
                                <span>{unreadCount} Unread</span>
                            </div>

                            <div className="notification-actions">

                                <button
                                    type="button"
                                    onClick={markAllAsRead}
                                    disabled={unreadCount === 0}
                                >
                                    Mark all as read
                                </button>

                                <button
                                    type="button"
                                    onClick={clearNotifications}
                                    disabled={notifications.length === 0}
                                >
                                    Clear all
                                </button>

                            </div>

                            <div className="notification-list">

                                {loadingNotifications ? (

                                    <p className="no-notifications">
                                        Loading notifications...
                                    </p>

                                ) : visibleNotifications.length === 0 ? (

                                    <p className="no-notifications">
                                        You're all caught up!
                                    </p>

                                ) : (

                                    visibleNotifications.map(item => (

                                        <div
                                            key={item._id}
                                            className={`notification-item ${item.isRead ? 'read' : 'unread'}`}
                                            onClick={() =>
                                                handleNotificationClick(item)
                                            }
                                            style={{
                                                display: 'flex',
                                                alignItems: 'flex-start',
                                                gap: 12,
                                                position: 'relative',
                                                padding: '16px 22px',
                                                boxSizing: 'border-box',
                                                background: item.isRead
                                                    ? '#FFFFFF'
                                                    : '#FFFAF5',
                                                borderBottom: '1px solid #F5F5F4',
                                                cursor: 'pointer'
                                            }}
                                        >

                                            <span
                                                style={{
                                                    display: 'block',
                                                    position: 'static',
                                                    flex: '0 0 9px',
                                                    width: 9,
                                                    height: 9,
                                                    minWidth: 9,
                                                    marginTop: 6,
                                                    borderRadius: '50%',
                                                    background: item.isRead
                                                        ? '#D6D3D1'
                                                        : '#EA580C',
                                                    transform: 'none'
                                                }}
                                            />

                                            <div
                                                className="notification-content"
                                                style={{
                                                    flex: 1,
                                                    minWidth: 0
                                                }}
                                            >
                                                <h4>{item.title}</h4>
                                                <p>{item.message}</p>
                                                <span>
                                                    {formatTime(item.createdAt)}
                                                </span>
                                            </div>

                                        </div>

                                    ))

                                )}

                            </div>

                        </div>
                    )}

                </div>

                {/* Profile */}
                <div className="profile">

                    <div className="profile-avatar">

                        {profileImageUrl && !imageError ? (
                            <img
                                src={profileImageUrl}
                                alt="Profile"
                                onError={() => setImageError(true)}
                            />
                        ) : (
                            initial
                        )}

                    </div>

                    <div className="profile-info">
                        <h4>{displayName}</h4>
                        <p>{displayRole}</p>

                        {displayEmail && (
                            <span className="profile-email">
                                {displayEmail}
                            </span>
                        )}
                    </div>

                </div>

            </div>

        </div>
    )
}

export default Navbar
