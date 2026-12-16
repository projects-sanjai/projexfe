
import React, { useEffect, useState } from 'react'

import {
    Plus,
    Search,
    Users,
    Mail,
    Briefcase,
    Pencil,
    Trash2,
    X,
    Eye,
    UserCheck,
    FolderKanban,
    ChevronLeft,
    ChevronRight,
    Filter,
    Copy,
    Clock,
    Send,
    RefreshCw,
    Check
} from 'lucide-react'

import './TeamMembers.css'

import API from '../config/api'
import ConfirmDialog from '../Components/ConfirmDialog'
import { useToast } from '../Components/Toast'

const ROLES = [
    'Project Manager',
    'Frontend Developer',
    'Backend Developer',
    'Full Stack Developer',
    'UI/UX Designer',
    'Tester'
]

const COLORS = ['orange', 'blue', 'purple', 'green']

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

const emptyForm = {
    name: '',
    email: '',
    role: ROLES[0],
    projectIds: []
}

function TeamMembers({ projects = [], members = [], setMembers }) {

    const toast = useToast()

    const [showForm, setShowForm] = useState(false)
    const [form, setForm] = useState(emptyForm)
    const [errors, setErrors] = useState({})
    const [editId, setEditId] = useState(null)
    const [saving, setSaving] = useState(false)

    const [workspace, setWorkspace] = useState(null)
    const [editingWorkspaceName, setEditingWorkspaceName] = useState(false)
    const [workspaceNameDraft, setWorkspaceNameDraft] = useState('')
    const [savingWorkspaceName, setSavingWorkspaceName] = useState(false)
    const [invitations, setInvitations] = useState([])
    const [loadingWorkspace, setLoadingWorkspace] = useState(true)
    const [loadingInvitations, setLoadingInvitations] = useState(true)

    const [searchTerm, setSearchTerm] = useState('')
    const [roleFilter, setRoleFilter] = useState('All')

    const [currentPage, setCurrentPage] = useState(1)
    const membersPerPage = 8

    const [pendingDelete, setPendingDelete] = useState(null)
    const [selectedMember, setSelectedMember] = useState(null)

    const serverUrl = (
        import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
    ).replace(/\/api\/?$/, '')

    const getProfileImageUrl = picture => {
        if (!picture) return ''

        return picture.startsWith('http')
            ? picture
            : `${serverUrl}${picture}`
    }

    const fetchWorkspace = async () => {
        try {
            const response = await API.get('/users/workspace')
            setWorkspace(response.data)
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                'Could not load workspace information.'
            )
        } finally {
            setLoadingWorkspace(false)
        }
    }

    const fetchMembers = async () => {
        try {
            const response = await API.get('/users')

            const loadedMembers = (response.data || []).map(
                (member, index) => ({
                    ...member,
                    id: member.id || member._id,
                    role: member.designation || ROLES[0],
                    profilePicture: member.profilePicture || '',
                    projects: member.projects || [],
                    color: COLORS[index % COLORS.length]
                })
            )

            setMembers(loadedMembers)

        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                'Could not load team members.'
            )
        }
    }

    const fetchInvitations = async () => {
        try {
            const response = await API.get('/users/invitations')
            setInvitations(response.data || [])
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                'Could not load pending invitations.'
            )
        } finally {
            setLoadingInvitations(false)
        }
    }

    useEffect(() => {
        fetchMembers()
        fetchWorkspace()
        fetchInvitations()
    }, [setMembers])

    const updateField = (field, value) => {
        setForm(prev => ({
            ...prev,
            [field]: value
        }))

        setErrors(prev => ({
            ...prev,
            [field]: ''
        }))
    }

    const handleProjectChange = projectId => {
        setForm(prev => {
            const alreadySelected = prev.projectIds.includes(projectId)

            return {
                ...prev,
                projectIds: alreadySelected
                    ? prev.projectIds.filter(id => id !== projectId)
                    : [...prev.projectIds, projectId]
            }
        })

        setErrors(prev => ({
            ...prev,
            projectIds: ''
        }))
    }

    const resetForm = () => {
        setForm(emptyForm)
        setErrors({})
        setEditId(null)
        setShowForm(false)
    }

    // Open the invitation form and smoothly scroll to it.
    const openInviteForm = () => {
        setForm(emptyForm)
        setErrors({})
        setEditId(null)
        setShowForm(true)

        window.setTimeout(() => {
            document.querySelector('.member-form')?.scrollIntoView({
                behavior: 'smooth',
                block: 'center'
            })
        }, 100)
    }

    const validate = () => {
        const newErrors = {}

        const name = form.name.trim()
        const email = form.email.trim()

        if (editId !== null) {
            if (!name) {
                newErrors.name = 'Full name is required.'
            } else if (name.length < 2) {
                newErrors.name = 'Name must be at least 2 characters.'
            }
        }

        if (!email) {
            newErrors.email = 'Email address is required.'
        } else if (!EMAIL_REGEX.test(email)) {
            newErrors.email = 'Enter a valid email address.'
        } else if (
            members.some(
                member =>
                    member.email.toLowerCase() === email.toLowerCase() &&
                    String(member.id) !== String(editId)
            )
        ) {
            newErrors.email = 'This email already belongs to a team member.'
        }

        if (
            editId === null &&
            invitations.some(
                invitation =>
                    invitation.email?.toLowerCase() === email.toLowerCase()
            )
        ) {
            newErrors.email = 'An invitation is already pending for this email.'
        }

        if (!ROLES.includes(form.role)) {
            newErrors.role = 'Please select a valid designation.'
        }

        return newErrors
    }

    const handleSubmit = async e => {
        e.preventDefault()

        const newErrors = validate()

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors)
            toast.error('Please fix the highlighted fields.')
            return
        }

        const memberData = {
            email: form.email.trim(),
            designation: form.role,
            projectIds: form.projectIds
        }

        if (editId !== null) {
            memberData.name = form.name.trim()
        }

        try {
            setSaving(true)

            if (editId !== null) {
                const response = await API.put(
                    `/users/${editId}`,
                    memberData
                )

                const updatedMember = {
                    ...response.data,
                    id: response.data.id || response.data._id,
                    role: response.data.designation,
                    profilePicture: response.data.profilePicture || '',
                    projects: response.data.projects || [],
                    color:
                        members.find(
                            member => String(member.id) === String(editId)
                        )?.color || 'orange'
                }

                setMembers(prev =>
                    prev.map(member =>
                        String(member.id) === String(editId)
                            ? updatedMember
                            : member
                    )
                )

                setSelectedMember(null)
                toast.success(`${updatedMember.name} updated.`)

            } else {
                await API.post('/users', memberData)

                toast.success(
                    `Invitation sent to ${form.email.trim()}.`
                )

                await fetchInvitations()
            }

            resetForm()

        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                (
                    editId !== null
                        ? 'Could not update team member.'
                        : 'Could not send invitation.'
                )
            )
        } finally {
            setSaving(false)
        }
    }

    const handleEdit = member => {
        const assignedProjectIds = (member.projects || []).map(
            project => String(project.id || project._id)
        )

        setForm({
            name: member.name || '',
            email: member.email || '',
            role: member.designation || member.role || ROLES[0],
            projectIds: assignedProjectIds
        })

        setErrors({})
        setEditId(member.id)
        setShowForm(true)
        setSelectedMember(null)

        window.setTimeout(() => {
            document.querySelector('.member-form')?.scrollIntoView({
                behavior: 'smooth',
                block: 'center'
            })
        }, 100)
    }

    const confirmDelete = async () => {
        if (!pendingDelete) return

        try {
            const memberId = pendingDelete.id
            const removedName = pendingDelete.name

            await API.delete(`/users/${memberId}`)

            setMembers(prev =>
                prev.filter(
                    member => String(member.id) !== String(memberId)
                )
            )

            if (String(editId) === String(memberId)) {
                resetForm()
            }

            if (
                selectedMember &&
                String(selectedMember.id) === String(memberId)
            ) {
                setSelectedMember(null)
            }

            setPendingDelete(null)

            toast.success(`${removedName} removed from the team.`)

        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                'Could not delete team member.'
            )
        }
    }

    const copyWorkspaceCode = async () => {
        if (!workspace?.inviteCode) return

        try {
            await navigator.clipboard.writeText(workspace.inviteCode)
            toast.success('Workspace code copied.')
        } catch {
            toast.error('Could not copy the workspace code.')
        }
    }

    const beginWorkspaceRename = () => {
        setWorkspaceNameDraft(workspace?.name || '')
        setEditingWorkspaceName(true)
    }

    const cancelWorkspaceRename = () => {
        setEditingWorkspaceName(false)
        setWorkspaceNameDraft('')
    }

    const saveWorkspaceName = async event => {
        event.preventDefault()

        const name = workspaceNameDraft.trim()

        if (!name || name.length > 80) {
            toast.error('Workspace name must be between 1 and 80 characters.')
            return
        }

        try {
            setSavingWorkspaceName(true)

            const response = await API.put('/users/workspace', { name })

            setWorkspace(response.data)
            setEditingWorkspaceName(false)
            toast.success('Workspace name updated.')
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                'Could not update workspace name.'
            )
        } finally {
            setSavingWorkspaceName(false)
        }
    }

    const formatDate = date => {
        if (!date) return 'Not available'

        return new Date(date).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        })
    }

   const getInvitationStatus = invitation => {
    if (!invitation) return 'Pending'

    const status = String(
        invitation.status || 'pending'
    ).toLowerCase()

    if (
        status === 'pending' &&
        invitation.expiresAt &&
        !Number.isNaN(new Date(invitation.expiresAt).getTime()) &&
        new Date(invitation.expiresAt) <= new Date()
    ) {
        return 'Expired'
    }

    if (status === 'pending') return 'Pending'
    if (status === 'accepted') return 'Accepted'
    if (status === 'expired') return 'Expired'

    return status.charAt(0).toUpperCase() + status.slice(1)
}

    const assignedMembers = members.filter(
        member => member.projects?.length > 0
    ).length

    const unassignedMembers = members.length - assignedMembers

    const activeDesignations = new Set(
        members.map(member => member.designation || member.role)
    ).size

    const term = searchTerm.trim().toLowerCase()

    const filteredMembers = members.filter(member => {
        const designation = member.designation || member.role || ''

        return (
            (
                (member.name || '').toLowerCase().includes(term) ||
                (member.email || '').toLowerCase().includes(term) ||
                designation.toLowerCase().includes(term)
            ) &&
            (roleFilter === 'All' || designation === roleFilter)
        )
    })

    const totalPages = Math.ceil(
        filteredMembers.length / membersPerPage
    )

    const paginatedMembers = filteredMembers.slice(
        (currentPage - 1) * membersPerPage,
        currentPage * membersPerPage
    )

    useEffect(() => {
        setCurrentPage(1)
    }, [searchTerm, roleFilter])

    useEffect(() => {
        if (totalPages > 0 && currentPage > totalPages) {
            setCurrentPage(totalPages)
        }
    }, [currentPage, totalPages])

    const getInitials = name => {
        return (name || 'U')
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map(part => part.charAt(0).toUpperCase())
            .join('')
    }

    return (
        <div className="team-page">

            {/* Premium Clean Page Header */}
            <div className="team-heading">

                <div className="team-heading-main">
                    <div className="team-heading-icon">
                        <Users size={25} strokeWidth={2} />
                    </div>

                    <div className="team-heading-content">
                        <span className="team-eyebrow">
                            WORKSPACE
                        </span>

                        <h1>Team Members</h1>

                        <p>
                            Invite your team, manage responsibilities and
                            keep everyone connected.
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    className="add-member-btn"
                    onClick={openInviteForm}
                    aria-expanded={showForm}
                >
                    <Plus size={18} />
                    Invite Member
                </button>

            </div>

            {/* Workspace Invitation Code */}
            <div className="workspace-invite-panel">

                <div className="workspace-invite-content">
                    <div className="workspace-invite-icon">
                        <Users size={23} />
                    </div>

                    <div>
                        <span className="workspace-panel-eyebrow">
                            YOUR WORKSPACE
                        </span>

                        <div className="workspace-name-row">
                            {editingWorkspaceName ? (
                                <form
                                    className="workspace-rename-form"
                                    onSubmit={saveWorkspaceName}
                                >
                                    <input
                                        type="text"
                                        value={workspaceNameDraft}
                                        onChange={event =>
                                            setWorkspaceNameDraft(event.target.value)
                                        }
                                        maxLength={80}
                                        aria-label="Workspace name"
                                        autoFocus
                                        disabled={savingWorkspaceName}
                                    />

                                    <button
                                        type="submit"
                                        className="workspace-rename-save"
                                        disabled={savingWorkspaceName}
                                    >
                                        <Check size={15} />
                                        Save
                                    </button>

                                    <button
                                        type="button"
                                        className="workspace-rename-cancel"
                                        onClick={cancelWorkspaceRename}
                                        disabled={savingWorkspaceName}
                                    >
                                        Cancel
                                    </button>
                                </form>
                            ) : (
                                <>
                                    <h2>
                                        {loadingWorkspace
                                            ? 'Loading workspace...'
                                            : workspace?.name || 'Workspace'}
                                    </h2>

                                    {!loadingWorkspace && workspace && (
                                        <button
                                            type="button"
                                            className="workspace-rename-trigger"
                                            onClick={beginWorkspaceRename}
                                            aria-label="Rename workspace"
                                        >
                                            <Pencil size={14} />
                                            Rename
                                        </button>
                                    )}
                                </>
                            )}
                        </div>

                        <p>
                            Share this code with people you want to join
                            your workspace. They will register as Users.
                        </p>
                    </div>
                </div>

                <div className="workspace-code-area">
                    <div className="workspace-code-display">
                        <span>WORKSPACE CODE</span>
                        <strong>
                            {loadingWorkspace
                                ? 'Loading...'
                                : workspace?.inviteCode || 'Unavailable'}
                        </strong>
                    </div>

                    <button
                        type="button"
                        className="copy-workspace-code-btn"
                        onClick={copyWorkspaceCode}
                        disabled={!workspace?.inviteCode}
                    >
                        <Copy size={16} />
                        Copy Code
                    </button>
                </div>

            </div>

            {/* Statistics */}
            <div className="team-stats">

                <div className="team-stat-card stat-orange">
                    <div className="team-stat-icon">
                        <Users size={23} />
                    </div>

                    <div className="team-stat-content">
                        <span>Total Members</span>
                        <h3>{members.length}</h3>
                        <small>Registered team members</small>
                    </div>
                </div>

                <div className="team-stat-card stat-green">
                    <div className="team-stat-icon">
                        <UserCheck size={23} />
                    </div>

                    <div className="team-stat-content">
                        <span>Project Assigned</span>
                        <h3>{assignedMembers}</h3>
                        <small>Members with projects</small>
                    </div>
                </div>

                <div className="team-stat-card stat-blue">
                    <div className="team-stat-icon">
                        <FolderKanban size={23} />
                    </div>

                    <div className="team-stat-content">
                        <span>Available Members</span>
                        <h3>{unassignedMembers}</h3>
                        <small>Without project assignments</small>
                    </div>
                </div>

                <div className="team-stat-card stat-purple">
                    <div className="team-stat-icon">
                        <Briefcase size={23} />
                    </div>

                    <div className="team-stat-content">
                        <span>Designations</span>
                        <h3>{activeDesignations}</h3>
                        <small>Different team roles</small>
                    </div>
                </div>

            </div>

            {/* Invite / Edit Form */}
            {showForm && (
                <div className="member-form">

                    <div className="member-form-heading">
                        <div>
                            <span className="form-eyebrow">
                                TEAM MANAGEMENT
                            </span>

                            <h3>
                                {editId !== null
                                    ? 'Edit Team Member'
                                    : 'Invite New Member'}
                            </h3>

                            <p>
                                {editId !== null
                                    ? 'Update member details and project assignments.'
                                    : 'Send an invitation link to this email address. The person will create their own password.'}
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={resetForm}
                            className="close-member-form"
                            aria-label="Close form"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    <form onSubmit={handleSubmit} noValidate>

                        {editId !== null && (
                            <div className="member-input-group">
                                <label htmlFor="member-name">
                                    Full Name <span>*</span>
                                </label>

                                <input
                                    id="member-name"
                                    type="text"
                                    placeholder="Enter full name"
                                    value={form.name}
                                    onChange={e =>
                                        updateField('name', e.target.value)
                                    }
                                    className={errors.name ? 'input-error' : ''}
                                />

                                {errors.name && (
                                    <span className="field-error">
                                        {errors.name}
                                    </span>
                                )}
                            </div>
                        )}

                        <div className="member-input-group">
                            <label htmlFor="member-email">
                                Email Address <span>*</span>
                            </label>

                            <input
                                id="member-email"
                                type="email"
                                placeholder="name@example.com"
                                value={form.email}
                                onChange={e =>
                                    updateField('email', e.target.value)
                                }
                                className={errors.email ? 'input-error' : ''}
                            />

                            {errors.email && (
                                <span className="field-error">
                                    {errors.email}
                                </span>
                            )}
                        </div>

                        <div className="member-input-group">
                            <label htmlFor="member-role">
                                Designation <span>*</span>
                            </label>

                            <select
                                id="member-role"
                                value={form.role}
                                onChange={e =>
                                    updateField('role', e.target.value)
                                }
                            >
                                {ROLES.map(role => (
                                    <option key={role} value={role}>
                                        {role}
                                    </option>
                                ))}
                            </select>

                            {errors.role && (
                                <span className="field-error">
                                    {errors.role}
                                </span>
                            )}
                        </div>

                        {/* Project Selection */}
                        <div className="member-input-group project-field">
                            <div className="project-field-heading">
                                <div>
                                    <label>
                                        Assigned Projects
                                    </label>
                                    <p>
                                        Optional · Select one or multiple
                                        projects.
                                    </p>
                                </div>

                                <span className="project-selected-badge">
                                    {form.projectIds.length} selected
                                </span>
                            </div>

                            {projects.length > 0 ? (
                                <div className="member-project-options">
                                    {projects.map(project => {
                                        const projectId = String(
                                            project.id || project._id
                                        )

                                        const checked =
                                            form.projectIds.includes(projectId)

                                        return (
                                            <label
                                                className={`member-project-option ${checked ? 'selected' : ''}`}
                                                key={projectId}
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={checked}
                                                    onChange={() =>
                                                        handleProjectChange(
                                                            projectId
                                                        )
                                                    }
                                                />

                                                <span className="project-checkmark">
                                                    {checked ? '✓' : ''}
                                                </span>

                                                <span className="project-option-name">
                                                    {project.name}
                                                </span>
                                            </label>
                                        )
                                    })}
                                </div>
                            ) : (
                                <div className="no-project-options">
                                    <FolderKanban size={20} />
                                    <span>
                                        No projects available. You can
                                        assign projects later.
                                    </span>
                                </div>
                            )}
                        </div>

                        <div className="member-form-buttons">
                            <button
                                type="button"
                                className="cancel-member-btn"
                                onClick={resetForm}
                                disabled={saving}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                className="save-member-btn"
                                disabled={saving}
                            >
                                {saving
                                    ? 'Please wait...'
                                    : editId !== null
                                        ? 'Save Changes'
                                        : (
                                            <>
                                                <Send size={15} />
                                                Send Invitation
                                            </>
                                        )}
                            </button>
                        </div>

                    </form>
                </div>
            )}

            {/* Pending Invitations */}
            <div className="pending-invitations-section">

                <div className="directory-heading">
                    <div>
                        <h2>Pending Invitations</h2>
                        <p>
                            People who have been invited but have not
                            completed registration.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="refresh-invitations-btn"
                        onClick={fetchInvitations}
                        title="Refresh invitations"
                    >
                        <RefreshCw size={16} />
                        Refresh
                    </button>
                </div>

                {loadingInvitations ? (
                    <div className="invitations-empty">
                        Loading invitations...
                    </div>
                ) : invitations.length > 0 ? (
                    <div className="invitations-list">
                        {invitations.map(invitation => (
                            <div
                                className="invitation-card"
                                key={invitation.id || invitation._id}
                            >
                                <div className="invitation-card-icon">
                                    <Mail size={19} />
                                </div>

                                <div className="invitation-card-info">
                                    <strong>{invitation.email}</strong>

                                    <span>
                                        {invitation.designation || 'Team Member'}
                                    </span>

                                    <small>
                                        {invitation.projectIds?.length || 0}
                                        {' '}project(s) selected
                                    </small>
                                </div>

                                <div className="invitation-card-meta">
                                    <span
                                        className={`invitation-status ${
                                        (getInvitationStatus(invitation) || 'Pending').toLowerCase()
                                        }`}
                                    >
                                        <Clock size={13} />
                                        {getInvitationStatus(invitation)}
                                    </span>

                                    <small>
                                        Expires: {formatDate(invitation.expiresAt)}
                                    </small>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="invitations-empty">
                        <Mail size={23} />
                        <span>No pending invitations.</span>
                    </div>
                )}

            </div>

            {/* Members Section */}
            <div className="team-directory">

                <div className="directory-heading">
                    <div>
                        <h2>Team Directory</h2>
                        <p>
                            Browse and manage your registered workspace members.
                        </p>
                    </div>

                    <span className="directory-count">
                        {filteredMembers.length} member(s)
                    </span>
                </div>

                {/* Search and Filters */}
                <div className="team-toolbar">

                    <div className="team-search">
                        <Search size={19} />

                        <input
                            type="text"
                            placeholder="Search name, email or designation..."
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            aria-label="Search members"
                        />

                        {searchTerm && (
                            <button
                                type="button"
                                onClick={() => setSearchTerm('')}
                                aria-label="Clear search"
                            >
                                <X size={16} />
                            </button>
                        )}
                    </div>

                    <div className="team-role-filter">
                        <Filter size={17} />

                        <select
                            id="role-filter"
                            value={roleFilter}
                            onChange={e => setRoleFilter(e.target.value)}
                            aria-label="Filter by designation"
                        >
                            <option value="All">All Designations</option>

                            {ROLES.map(role => (
                                <option key={role} value={role}>
                                    {role}
                                </option>
                            ))}
                        </select>
                    </div>

                </div>

                {/* Member Cards */}
                <div className="team-members-grid">

                    {filteredMembers.length > 0 ? (
                        paginatedMembers.map(member => {
                            const profileImageUrl = getProfileImageUrl(
                                member.profilePicture
                            )

                            const designation =
                                member.designation ||
                                member.role ||
                                'Team Member'

                            return (
                                <div
                                    className="team-member-card"
                                    key={member.id}
                                >

                                    <div className="member-card-top">
                                        <div className={`member-avatar avatar-${member.color || 'orange'}`}>
                                            <span>
                                                {getInitials(member.name)}
                                            </span>

                                            {profileImageUrl && (
                                                <img
                                                    src={profileImageUrl}
                                                    alt={`${member.name}'s profile`}
                                                    onError={e =>
                                                        e.currentTarget.remove()
                                                    }
                                                />
                                            )}
                                        </div>

                                        <div className="member-card-actions">
                                            <button
                                                type="button"
                                                className="edit-member-btn"
                                                onClick={() => handleEdit(member)}
                                                title="Edit Member"
                                                aria-label={`Edit ${member.name}`}
                                            >
                                                <Pencil size={16} />
                                            </button>

                                            <button
                                                type="button"
                                                className="delete-member-btn"
                                                onClick={() =>
                                                    setPendingDelete(member)
                                                }
                                                title="Delete Member"
                                                aria-label={`Delete ${member.name}`}
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </div>

                                    <div className="member-info">
                                        <h3>{member.name}</h3>

                                        <span className="member-role">
                                            {designation}
                                        </span>

                                        <div className="member-detail">
                                            <Mail size={16} />
                                            <span>{member.email}</span>
                                        </div>

                                        <div className="member-detail">
                                            <Briefcase size={16} />
                                            <span>
                                                {member.projects?.length
                                                    ? `${member.projects.length} assigned project(s)`
                                                    : 'No project assigned'}
                                            </span>
                                        </div>

                                        <div className="member-project-tags">
                                            {member.projects?.length > 0 ? (
                                                member.projects.slice(0, 2).map(
                                                    project => (
                                                        <span key={project.id || project._id}>
                                                            {project.name}
                                                        </span>
                                                    )
                                                )
                                            ) : (
                                                <span className="unassigned-tag">
                                                    Available for assignment
                                                </span>
                                            )}

                                            {member.projects?.length > 2 && (
                                                <span className="more-projects">
                                                    +{member.projects.length - 2} more
                                                </span>
                                            )}
                                        </div>

                                        <button
                                            type="button"
                                            className="view-member-btn"
                                            onClick={() =>
                                                setSelectedMember(member)
                                            }
                                        >
                                            <Eye size={16} />
                                            View Profile
                                        </button>
                                    </div>

                                </div>
                            )
                        })
                    ) : (
                        <div className="no-members">
                            <div className="empty-team-icon">
                                <Users size={30} />
                            </div>

                            <h3>
                                {members.length === 0
                                    ? 'Your team is waiting'
                                    : 'No members found'}
                            </h3>

                            <p>
                                {members.length === 0
                                    ? 'Invite your first team member to get started.'
                                    : 'Try another search term or change the designation filter.'}
                            </p>

                            {members.length === 0 && (
                                <button
                                    type="button"
                                    onClick={openInviteForm}
                                >
                                    <Plus size={17} />
                                    Invite First Member
                                </button>
                            )}
                        </div>
                    )}

                </div>

                {/* Pagination */}
                {filteredMembers.length > membersPerPage && (
                    <div className="team-pagination">

                        <span className="pagination-info">
                            Showing{' '}
                            {(currentPage - 1) * membersPerPage + 1}
                            {' '}to{' '}
                            {Math.min(
                                currentPage * membersPerPage,
                                filteredMembers.length
                            )}
                            {' '}of {filteredMembers.length}
                        </span>

                        <div className="pagination-controls">
                            <button
                                type="button"
                                onClick={() =>
                                    setCurrentPage(prev => Math.max(1, prev - 1))
                                }
                                disabled={currentPage === 1}
                                aria-label="Previous page"
                            >
                                <ChevronLeft size={17} />
                            </button>

                            {Array.from(
                                { length: totalPages },
                                (_, index) => index + 1
                            ).map(page => (
                                <button
                                    type="button"
                                    key={page}
                                    className={
                                        currentPage === page ? 'active' : ''
                                    }
                                    onClick={() => setCurrentPage(page)}
                                >
                                    {page}
                                </button>
                            ))}

                            <button
                                type="button"
                                onClick={() =>
                                    setCurrentPage(prev =>
                                        Math.min(totalPages, prev + 1)
                                    )
                                }
                                disabled={currentPage === totalPages}
                                aria-label="Next page"
                            >
                                <ChevronRight size={17} />
                            </button>
                        </div>

                    </div>
                )}

            </div>

            {/* Member Profile Popup */}
            {selectedMember && (
                <div
                    className="member-profile-overlay"
                    onClick={() => setSelectedMember(null)}
                >
                    <div
                        className="member-profile-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="member-profile-name"
                        onClick={e => e.stopPropagation()}
                    >
                        <button
                            type="button"
                            className="member-profile-close"
                            onClick={() => setSelectedMember(null)}
                            aria-label="Close profile"
                        >
                            <X size={20} />
                        </button>

                        <div className="member-profile-header">
                            <div className="member-profile-avatar">
                                <span>
                                    {getInitials(selectedMember.name)}
                                </span>

                                {getProfileImageUrl(
                                    selectedMember.profilePicture
                                ) && (
                                    <img
                                        src={getProfileImageUrl(
                                            selectedMember.profilePicture
                                        )}
                                        alt={`${selectedMember.name}'s profile`}
                                        onError={e =>
                                            e.currentTarget.remove()
                                        }
                                    />
                                )}
                            </div>

                            <span className="profile-label">
                                TEAM MEMBER PROFILE
                            </span>

                            <h2 id="member-profile-name">
                                {selectedMember.name}
                            </h2>

                            <span className="member-role">
                                {selectedMember.designation ||
                                    selectedMember.role ||
                                    'Team Member'}
                            </span>
                        </div>

                        <div className="member-profile-details">

                            <div className="member-profile-detail">
                                <div className="profile-detail-icon">
                                    <Mail size={18} />
                                </div>

                                <div>
                                    <strong>Email Address</strong>
                                    <span>{selectedMember.email}</span>
                                </div>
                            </div>

                            <div className="member-profile-detail">
                                <div className="profile-detail-icon">
                                    <Briefcase size={18} />
                                </div>

                                <div>
                                    <strong>Assigned Projects</strong>

                                    <span>
                                        {selectedMember.projects?.length
                                            ? selectedMember.projects
                                                .map(project => project.name)
                                                .join(', ')
                                            : 'No projects assigned'}
                                    </span>
                                </div>
                            </div>

                            <div className="member-profile-detail">
                                <div className="profile-detail-icon">
                                    <Users size={18} />
                                </div>

                                <div>
                                    <strong>Project Count</strong>
                                    <span>
                                        {selectedMember.projects?.length || 0}
                                        {' '}project(s)
                                    </span>
                                </div>
                            </div>

                        </div>

                        <div className="profile-modal-actions">
                            <button
                                type="button"
                                onClick={() => handleEdit(selectedMember)}
                            >
                                <Pencil size={16} />
                                Edit Member
                            </button>
                        </div>

                    </div>
                </div>
            )}

            {/* Delete Confirmation */}
            <ConfirmDialog
                open={pendingDelete !== null}
                title="Delete team member?"
                message={
                    pendingDelete
                        ? `${pendingDelete.name} will be removed from the team and their task assignments. Shared tasks and projects will remain.`
                        : ''
                }
                confirmLabel="Delete"
                danger
                onConfirm={confirmDelete}
                onCancel={() => setPendingDelete(null)}
            />

        </div>
    )
}

export default TeamMembers
