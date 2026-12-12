
    import React, { useState, useEffect } from 'react'
    import { useAuth } from '../Context/AuthContext'

    import {
        UserRound,
        Lock,
        Bell,
        Save,
        Eye,
        EyeOff,
        Camera,
        Trash2,
        Settings as SettingsIcon
    } from 'lucide-react'

    import './Settings.css'
    import './Login.css'

    import API from '../config/api'
    import { useToast } from '../Components/Toast'

    const ROLES = [
        'Project Manager',
        'Frontend Developer',
        'Backend Developer',
        'Full Stack Developer',
        'UI/UX Designer',
        'Tester'
    ]

    const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    const emptyPasswords = {
        current: '',
        next: '',
        confirm: ''
    }

    const defaultNotificationPrefs = {
        task: true,
        project: true,
        deadlineReminders: true
    }

    const getImageUrl = (picture) => {
        if (!picture) return ''

        if (
            picture.startsWith('http://') ||
            picture.startsWith('https://') ||
            picture.startsWith('blob:') ||
            picture.startsWith('data:')
        ) {
            return picture
        }

        const serverUrl = (
            import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
        ).replace(/\/api\/?$/, '')

        return `${serverUrl}${picture.startsWith('/') ? '' : '/'}${picture}`
    }

    function Settings({
        name,
        setName,
        email,
        setEmail,
        role,
        setRole,
        profilePicture,
        setProfilePicture,
        notificationPrefs = defaultNotificationPrefs,
        setNotificationPrefs
    }) {
        const toast = useToast()
        const { setUser } = useAuth()

        const showToast = (message, type = 'info') => {
            if (type === 'success') {
                toast.success(message)
            } else if (type === 'error') {
                toast.error(message)
            } else {
                toast.info(message)
            }
        }

        const [activeTab, setActiveTab] = useState('profile')

        const [formName, setFormName] = useState(name || '')
        const [formEmail, setFormEmail] = useState(email || '')
        const [formRole, setFormRole] = useState(role || '')

        const [passwords, setPasswords] = useState(emptyPasswords)

        const [showCurrent, setShowCurrent] = useState(false)
        const [showNext, setShowNext] = useState(false)
        const [showConfirm, setShowConfirm] = useState(false)

        const [selectedImage, setSelectedImage] = useState(null)
        const [previewImage, setPreviewImage] = useState(profilePicture || '')

        const [preferences, setPreferences] = useState({
            ...defaultNotificationPrefs,
            ...notificationPrefs
        })

        const [loading, setLoading] = useState(false)
        const [settingsLoading, setSettingsLoading] = useState(true)

        useEffect(() => {
            setFormName(name || '')
            setFormEmail(email || '')
            setFormRole(role || '')
        }, [name, email, role])

        useEffect(() => {
            setPreviewImage(profilePicture || '')
        }, [profilePicture])

        useEffect(() => {
            return () => {
                if (previewImage?.startsWith('blob:')) {
                    URL.revokeObjectURL(previewImage)
                }
            }
        }, [previewImage])

        useEffect(() => {
            const loadNotificationSettings = async () => {
                try {
                    const response = await API.get('/settings')

                    const saved = response.data?.notifications || {}

                    const updatedPreferences = {
                        task: saved.taskUpdates ?? true,
                        project: saved.projectUpdates ?? true,
                        deadlineReminders: saved.deadlineReminders ?? true
                    }

                    setPreferences(updatedPreferences)
                    setNotificationPrefs?.(updatedPreferences)

                } catch (error) {
                    console.error('Failed to load notification settings:', error)

                    showToast(
                        'Could not load notification settings',
                        'error'
                    )
                } finally {
                    setSettingsLoading(false)
                }
            }

            loadNotificationSettings()
        }, [])

        const getUpdatedProfile = async () => {
            const response = await API.get('/profile')
            return response.data?.user || response.data || {}
        }

        
const updateProfilePicture = (picture) => {
    setProfilePicture?.(picture)

    localStorage.setItem('projex:profilePicture', picture || '')

    setUser(previous => {
        if (!previous) return previous

        return {
            ...previous,
            profilePicture: picture || ''
        }
    })

    setPreviewImage(picture || '')
}


        const handleImageChange = (event) => {
            const file = event.target.files?.[0]

            if (!file) return

            const allowedTypes = [
                'image/jpeg',
                'image/jpg',
                'image/png',
                'image/webp'
            ]

            if (!allowedTypes.includes(file.type)) {
                showToast(
                    'Please select JPG, PNG or WEBP image',
                    'error'
                )

                event.target.value = ''
                return
            }

            if (file.size > 5 * 1024 * 1024) {
                showToast(
                    'Image must be smaller than 5MB',
                    'error'
                )

                event.target.value = ''
                return
            }

            setSelectedImage(file)

            const imageUrl = URL.createObjectURL(file)
            setPreviewImage(imageUrl)
        }

        const handleUploadPicture = async () => {
            if (!selectedImage) {
                showToast('Please select an image first', 'error')
                return
            }

            try {
                setLoading(true)

                const formData = new FormData()
                formData.append('profilePicture', selectedImage)

                const response = await API.put(
                    '/profile/picture',
                    formData
                )

                const updatedProfile =
                    response.data?.user || response.data || {}

                const picture = updatedProfile.profilePicture

                if (!picture) {
                    throw new Error('Server did not return the picture path.')
                }

                updateProfilePicture(picture)
                setSelectedImage(null)

                showToast(
                    'Profile picture updated successfully',
                    'success'
                )

            } catch (error) {
                console.error('Profile picture upload error:', error)

                showToast(
                    error.response?.data?.message ||
                    error.message ||
                    'Failed to upload picture',
                    'error'
                )
            } finally {
                setLoading(false)
            }
        }

        const handleRemovePicture = async () => {
            try {
                setLoading(true)

                const response = await API.delete('/profile/picture')

                let updatedProfile =
                    response.data?.user ||
                    response.data ||
                    {}

                if (updatedProfile.profilePicture === undefined) {
                    updatedProfile = await getUpdatedProfile()
                }

                const picture = updatedProfile.profilePicture || ''

                updateProfilePicture(picture)
                setSelectedImage(null)

                showToast(
                    'Profile picture removed successfully',
                    'success'
                )

            } catch (error) {
                console.error('Remove profile picture error:', error)

                showToast(
                    error.response?.data?.message ||
                    'Failed to remove picture',
                    'error'
                )

            } finally {
                setLoading(false)
            }
        }

        const handleSaveProfile = async () => {
            if (!formName.trim()) {
                showToast('Please enter your name', 'error')
                return
            }

            if (!EMAIL_REGEX.test(formEmail.trim())) {
                showToast('Please enter a valid email address', 'error')
                return
            }

            if (!formRole) {
                showToast('Please select your role', 'error')
                return
            }

            try {
                setLoading(true)

                const response = await API.put('/profile', {
                    name: formName.trim(),
                    email: formEmail.trim(),
                    designation: formRole
                })

                const updatedAccount = response.data?.user

                if (!updatedAccount) {
                    throw new Error(
                        'Updated profile was not returned by the server.'
                    )
                }

                const updatedName = updatedAccount.name
                const updatedEmail = updatedAccount.email
                const updatedDesignation = updatedAccount.designation

                setName?.(updatedName)
                setEmail?.(updatedEmail)
                setRole?.(updatedDesignation)

                setUser(previous => previous ? {
                    ...previous,
                    name: updatedName,
                    email: updatedEmail,
                    designation: updatedDesignation
                } : previous)

                showToast(
                    'Profile updated successfully',
                    'success'
                )

            } catch (error) {
                console.error('Save profile error:', error)

                showToast(
                    error.response?.data?.message ||
                    error.message ||
                    'Failed to update profile',
                    'error'
                )

            } finally {
                setLoading(false)
            }
        }

        
const handleChangePassword = async () => {
    if (
        !passwords.current ||
        !passwords.next ||
        !passwords.confirm
    ) {
        showToast('Please fill all password fields', 'error')
        return
    }

    if (passwords.next.length < 6) {
        showToast(
            'New password must contain at least 6 characters',
            'error'
        )
        return
    }

    if (
        !/[A-Za-z]/.test(passwords.next) ||
        !/\d/.test(passwords.next)
    ) {
        showToast(
            'Password must contain at least one letter and one number',
            'error'
        )
        return
    }

    if (passwords.next === passwords.current) {
        showToast(
            'New password must be different from your current password',
            'error'
        )
        return
    }

    if (passwords.next !== passwords.confirm) {
        showToast(
            'New passwords do not match',
            'error'
        )
        return
    }

    try {
        setLoading(true)

        await API.put('/profile/change-password', {
            currentPassword: passwords.current,
            newPassword: passwords.next
        })

        setPasswords(emptyPasswords)

        setShowCurrent(false)
        setShowNext(false)
        setShowConfirm(false)

        showToast(
            'Password changed successfully',
            'success'
        )

    } catch (error) {
        showToast(
            error.response?.data?.message ||
            'Failed to change password',
            'error'
        )

    } finally {
        setLoading(false)
    }
}


        const handleSaveNotifications = async () => {
            try {
                setLoading(true)

                await API.put('/settings', {
                    notifications: {
                        taskUpdates: preferences.task,
                        projectUpdates: preferences.project,
                        deadlineReminders: preferences.deadlineReminders
                    }
                })

                setNotificationPrefs?.(preferences)

                showToast(
                    'Notification preferences saved successfully',
                    'success'
                )

            } catch (error) {
                showToast(
                    error.response?.data?.message ||
                    'Failed to save notification preferences',
                    'error'
                )

            } finally {
                setLoading(false)
            }
        }

        const toggleNotification = (key) => {
            setPreferences(previous => ({
                ...previous,
                [key]: !previous[key]
            }))
        }

        const handleDiscardImage = () => {
            setSelectedImage(null)
            setPreviewImage(profilePicture || '')
        }

        return (
            <div className="settings-page">

                {/* Premium Clean Page Heading */}
                <div className="settings-header">
                    <div className="settings-heading-main">

                        <div className="settings-heading-icon">
                            <SettingsIcon size={25} strokeWidth={2} />
                        </div>

                        <div className="settings-heading-content">
                            <span className="settings-eyebrow">
                                PREFERENCES
                            </span>

                            <h1>Settings</h1>

                            <p>
                                Manage your account, security and preferences
                            </p>
                        </div>

                    </div>
                </div>

                <div className="settings-layout">

                    {/* Settings Sidebar */}
                    <div className="settings-sidebar">

                        <button
                            type="button"
                            className={activeTab === 'profile' ? 'active' : ''}
                            onClick={() => setActiveTab('profile')}
                        >
                            <UserRound size={18} />
                            Profile
                        </button>

                        <button
                            type="button"
                            className={activeTab === 'security' ? 'active' : ''}
                            onClick={() => setActiveTab('security')}
                        >
                            <Lock size={18} />
                            Security
                        </button>

                        <button
                            type="button"
                            className={activeTab === 'notifications' ? 'active' : ''}
                            onClick={() => setActiveTab('notifications')}
                        >
                            <Bell size={18} />
                            Notifications
                        </button>

                    </div>

                    {/* Settings Content */}
                    <div className="settings-content">

                        {/* PROFILE TAB */}
                        {activeTab === 'profile' && (
                            <div className="settings-section">

                                <h2>Profile Information</h2>
                                <p>Update your personal information</p>

                                <div className="profile-picture-section">

                                    <div className="settings-avatar">
                                        {previewImage ? (
                                            <img
                                                src={getImageUrl(previewImage)}
                                                alt="Profile"
                                            />
                                        ) : (
                                            <span>
                                                {formName?.charAt(0)?.toUpperCase() || 'U'}
                                            </span>
                                        )}
                                    </div>

                                    <div className="profile-picture-actions">

                                        <label className="upload-picture-btn">
                                            <Camera size={16} />
                                            Choose Picture

                                            <input
                                                type="file"
                                                accept="image/jpeg,image/png,image/webp"
                                                onChange={handleImageChange}
                                                hidden
                                            />
                                        </label>

                                        {selectedImage && (
                                            <button
                                                type="button"
                                                className="settings-save-btn"
                                                onClick={handleUploadPicture}
                                                disabled={loading}
                                            >
                                                {loading ? 'Uploading...' : 'Upload Picture'}
                                            </button>
                                        )}

                                        {selectedImage ? (
                                            <button
                                                type="button"
                                                className="remove-picture-btn"
                                                onClick={handleDiscardImage}
                                                disabled={loading}
                                            >
                                                <Trash2 size={15} />
                                                Discard Selection
                                            </button>
                                        ) : previewImage ? (
                                            <button
                                                type="button"
                                                className="remove-picture-btn"
                                                onClick={handleRemovePicture}
                                                disabled={loading}
                                            >
                                                <Trash2 size={15} />
                                                Remove Picture
                                            </button>
                                        ) : null}

                                    </div>

                                </div>

                                <div className="settings-form">

                                    <div className="settings-field">
                                        <label>Full Name</label>

                                        <input
                                            type="text"
                                            value={formName}
                                            onChange={(e) => setFormName(e.target.value)}
                                            placeholder="Enter your name"
                                        />
                                    </div>

                                    <div className="settings-field">
                                        <label>Email Address</label>

                                        <input
                                            type="email"
                                            value={formEmail}
                                            onChange={(e) => setFormEmail(e.target.value)}
                                            placeholder="Enter your email"
                                        />
                                    </div>

                                    <div className="settings-field">
                                        <label>Job Designation</label>

                                        <select
                                            value={formRole}
                                            onChange={(e) => setFormRole(e.target.value)}
                                        >
                                            <option value="">
                                                Select your designation
                                            </option>

                                            {ROLES.map(item => (
                                                <option key={item} value={item}>
                                                    {item}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                </div>

                                <button
                                    type="button"
                                    className="settings-save-btn"
                                    onClick={handleSaveProfile}
                                    disabled={loading}
                                >
                                    <Save size={16} />
                                    Save Profile
                                </button>

                            </div>
                        )}

                        {/* SECURITY TAB */}
                        {activeTab === 'security' && (
                            <div className="settings-section">

                                <h2>Change Password</h2>
                                <p>Update your account password</p>

                                <div className="settings-form">

                                    <div className="settings-field">
                                        <label>Current Password</label>

                                        <div className="password-input-wrapper">
                                            <input
                                                type={showCurrent ? 'text' : 'password'}
                                                value={passwords.current}
                                                onChange={(e) => setPasswords({
                                                    ...passwords,
                                                    current: e.target.value
                                                })}
                                                placeholder="Enter current password"
                                            />

                                            <button
                                                type="button"
                                                onClick={() => setShowCurrent(!showCurrent)}
                                            >
                                                {showCurrent
                                                    ? <EyeOff size={18} />
                                                    : <Eye size={18} />
                                                }
                                            </button>
                                        </div>
                                    </div>

                                    <div className="settings-field">
                                        <label>New Password</label>

                                        <div className="password-input-wrapper">
                                            <input
                                                type={showNext ? 'text' : 'password'}
                                                value={passwords.next}
                                                onChange={(e) => setPasswords({
                                                    ...passwords,
                                                    next: e.target.value
                                                })}
                                                placeholder="Enter new password"
                                            />

                                            <button
                                                type="button"
                                                onClick={() => setShowNext(!showNext)}
                                            >
                                                {showNext
                                                    ? <EyeOff size={18} />
                                                    : <Eye size={18} />
                                                }
                                            </button>
                                        </div>
                                    </div>

                                    <div className="settings-field">
                                        <label>Confirm New Password</label>

                                        <div className="password-input-wrapper">
                                            <input
                                                type={showConfirm ? 'text' : 'password'}
                                                value={passwords.confirm}
                                                onChange={(e) => setPasswords({
                                                    ...passwords,
                                                    confirm: e.target.value
                                                })}
                                                placeholder="Confirm new password"
                                            />

                                            <button
                                                type="button"
                                                onClick={() => setShowConfirm(!showConfirm)}
                                            >
                                                {showConfirm
                                                    ? <EyeOff size={18} />
                                                    : <Eye size={18} />
                                                }
                                            </button>
                                        </div>
                                    </div>

                                </div>

                                <button
                                    type="button"
                                    className="settings-save-btn"
                                    onClick={handleChangePassword}
                                    disabled={loading}
                                >
                                    <Lock size={16} />
                                    Change Password
                                </button>

                            </div>
                        )}

                        {/* NOTIFICATIONS TAB */}
                        {activeTab === 'notifications' && (
                            <div className="settings-section">

                                <h2>Notification Preferences</h2>
                                <p>Choose which updates you want to receive</p>

                                {settingsLoading ? (
                                    <p>Loading notification preferences...</p>
                                ) : (
                                    <div className="notification-settings-list">

                                        <div className="notification-setting">
                                            <div>
                                                <h3>Task Notifications</h3>
                                                <p>
                                                    Receive task assignment and status updates
                                                </p>
                                            </div>

                                            <label className="settings-switch">
                                                <input
                                                    type="checkbox"
                                                    checked={preferences.task}
                                                    onChange={() => toggleNotification('task')}
                                                />
                                                <span className="settings-slider"></span>
                                            </label>
                                        </div>

                                        <div className="notification-setting">
                                            <div>
                                                <h3>Project Notifications</h3>
                                                <p>
                                                    Receive updates about project changes
                                                </p>
                                            </div>

                                            <label className="settings-switch">
                                                <input
                                                    type="checkbox"
                                                    checked={preferences.project}
                                                    onChange={() => toggleNotification('project')}
                                                />
                                                <span className="settings-slider"></span>
                                            </label>
                                        </div>

                                        <div className="notification-setting">
                                            <div>
                                                <h3>Deadline Reminders</h3>
                                                <p>
                                                    Enable reminders for upcoming task deadlines
                                                </p>
                                            </div>

                                            <label className="settings-switch">
                                                <input
                                                    type="checkbox"
                                                    checked={preferences.deadlineReminders}
                                                    onChange={() => toggleNotification('deadlineReminders')}
                                                />
                                                <span className="settings-slider"></span>
                                            </label>
                                        </div>

                                    </div>
                                )}

                                <button
                                    type="button"
                                    className="settings-save-btn"
                                    onClick={handleSaveNotifications}
                                    disabled={loading || settingsLoading}
                                >
                                    <Save size={16} />
                                    Save Preferences
                                </button>

                            </div>
                        )}

                    </div>

                </div>

            </div>
        )
    }

    export default Settings
