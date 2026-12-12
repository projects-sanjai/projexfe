
import React, { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'

import {
    ArrowLeft,
    FolderKanban,
    CircleCheck,
    ChartNoAxesColumnIncreasing,
    ListTodo,
    Clock,
    Users,
    ShieldAlert,
    FileText,
    Upload,
    Download,
    Trash2,
    Paperclip
} from 'lucide-react'

import './ProjectDetails.css'

import API from '../config/api'
import { useAuth } from '../Context/AuthContext'
import ConfirmDialog from '../Components/ConfirmDialog'
import { useToast } from '../Components/Toast'

import { formatDate } from '../utils/format'

// Convert status and priority into CSS-friendly class names
const toClassName = value =>
    String(value || '').toLowerCase().replace(/\s+/g, '-')

// Format document size
const formatFileSize = size => {

    if (!size || size <= 0) {
        return '0 Bytes'
    }

    if (size < 1024) {
        return `${size} Bytes`
    }

    if (size < 1024 * 1024) {
        return `${(size / 1024).toFixed(1)} KB`
    }

    return `${(size / (1024 * 1024)).toFixed(2)} MB`

}

function ProjectDetails({ projects = [], setProjects }) {

    const navigate = useNavigate()
    const { id } = useParams()

    const { user } = useAuth()
    const toast = useToast()

    const isAdmin = user?.role === 'admin'

    // Current logged-in user's MongoDB ID
    const currentUserId = String(
        user?._id || user?.id || user?.userId || ''
    )

    const [loading, setLoading] = useState(true)
    const [pageError, setPageError] = useState('')

    // Project access control
    const [accessDenied, setAccessDenied] = useState(false)
    const [projectLoadFailed, setProjectLoadFailed] = useState(false)
    const [authorizedProjectId, setAuthorizedProjectId] = useState(null)

    const [isEditing, setIsEditing] = useState(false)
    const [editedName, setEditedName] = useState('')
    const [editedDescription, setEditedDescription] = useState('')
    const [editedDueDate, setEditedDueDate] = useState('')
    const [editError, setEditError] = useState('')
    const [saving, setSaving] = useState(false)

    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

    // Project Tasks
    const [projectTasks, setProjectTasks] = useState([])
    const [tasksLoading, setTasksLoading] = useState(false)
    const [updatingTaskId, setUpdatingTaskId] = useState(null)

    // Project Documents
    const [documents, setDocuments] = useState([])
    const [documentsLoading, setDocumentsLoading] = useState(false)
    const [selectedFiles, setSelectedFiles] = useState([])
    const [uploadingDocument, setUploadingDocument] = useState(false)
    const [downloadingDocumentId, setDownloadingDocumentId] = useState(null)
    const [deletingDocument, setDeletingDocument] = useState(false)
    const [documentToDelete, setDocumentToDelete] = useState(null)

    // Find project using MongoDB ID
    const project = projects.find(
        p => String(p.id) === String(id)
    )

    // =================================
    // FETCH PROJECT DETAILS
    // =================================

    useEffect(() => {

        let cancelled = false

        const fetchProject = async () => {

            try {

                setLoading(true)
                setPageError('')
                setAccessDenied(false)
                setProjectLoadFailed(false)
                setAuthorizedProjectId(null)
                setProjectTasks([])
                setDocuments([])

                const response = await API.get(`/projects/${id}`)

                if (cancelled) return

                const projectData = response.data.project || response.data

                const formattedProject = {
                    ...projectData,
                    id: projectData._id || projectData.id,
                    name: projectData.name,
                    description: projectData.description || '',
                    status: projectData.status || 'Pending',
                    progress: projectData.progress || 0
                }

                // Store the successfully loaded project
                setProjects(prev => {

                    const exists = prev.some(
                        p => String(p.id) === String(id)
                    )

                    if (exists) {

                        return prev.map(p =>
                            String(p.id) === String(id)
                                ? formattedProject
                                : p
                        )

                    }

                    return [...prev, formattedProject]

                })

                // Allow task and document loading only after project access succeeds
                setAuthorizedProjectId(String(id))

            } catch (err) {

                if (cancelled) return

                console.error('Project details loading error:', err)

                const statusCode = err.response?.status

                const message =
                    err.response?.data?.message ||
                    'Unable to load project details.'

                if (statusCode === 403 || statusCode === 404) {

                    setAccessDenied(true)

                    setProjects(prev =>
                        prev.filter(
                            p => String(p.id) !== String(id)
                        )
                    )

                    setProjectTasks([])
                    setDocuments([])
                    setAuthorizedProjectId(null)

                } else {

                    setPageError(message)
                    setProjectLoadFailed(true)

                }

            } finally {

                if (!cancelled) {
                    setLoading(false)
                }

            }

        }

        fetchProject()

        return () => {
            cancelled = true
        }

    }, [id, setProjects])

    // =================================
    // FETCH TASKS ONLY AFTER PROJECT ACCESS
    // =================================

    useEffect(() => {

        let cancelled = false

        const fetchProjectTasks = async () => {

            if (authorizedProjectId !== String(id)) {

                setProjectTasks([])
                setTasksLoading(false)

                return

            }

            try {

                setTasksLoading(true)

                const response = await API.get('/tasks')

                if (cancelled) return

                const allTasks = response.data

                const formattedTasks = allTasks
                    .filter(task => {

                        const taskProjectId =
                            task.project?._id ||
                            task.project?.id ||
                            task.project

                        return String(taskProjectId) === String(id)

                    })
                    .map(task => {

                        const assignedUsers = Array.isArray(task.assignedTo)
                            ? task.assignedTo
                            : task.assignedTo
                                ? [task.assignedTo]
                                : []

                        const assignedToIds = assignedUsers.map(member => {

                            if (typeof member === 'object') {
                                return String(member._id || member.id || '')
                            }

                            return String(member)

                        }).filter(Boolean)

                        const assignedNames = assignedUsers.map(member =>
                            typeof member === 'object'
                                ? member.name
                                : 'Team Member'
                        ).filter(Boolean)

                        return {

                            id: task._id || task.id,
                            name: task.title || task.name,
                            description: task.description || '',
                            assignedTo: assignedNames,
                            assignedToIds,
                            priority: task.priority,
                            status: task.status,
                            dueDate: task.dueDate

                        }

                    })

                setProjectTasks(formattedTasks)

            } catch (error) {

                if (cancelled) return

                console.error('Project tasks loading error:', error)

                toast.error(
                    error.response?.data?.message ||
                    'Unable to load project tasks.'
                )

            } finally {

                if (!cancelled) {
                    setTasksLoading(false)
                }

            }

        }

        fetchProjectTasks()

        return () => {
            cancelled = true
        }

    }, [id, authorizedProjectId])

    // =================================
    // FETCH PROJECT DOCUMENTS
    // =================================

    useEffect(() => {

        let cancelled = false

        const fetchDocuments = async () => {

            if (authorizedProjectId !== String(id)) {

                setDocuments([])
                setDocumentsLoading(false)

                return

            }

            try {

                setDocumentsLoading(true)

                const response = await API.get(
                    `/projects/${id}/documents`
                )

                if (cancelled) return

                const documentList = Array.isArray(response.data)
                    ? response.data
                    : response.data.documents || []

                setDocuments(documentList)

            } catch (error) {

                if (cancelled) return

                console.error('Project documents loading error:', error)

                toast.error(
                    error.response?.data?.message ||
                    'Unable to load project documents.'
                )

            } finally {

                if (!cancelled) {
                    setDocumentsLoading(false)
                }

            }

        }

        fetchDocuments()

        return () => {
            cancelled = true
        }

    }, [id, authorizedProjectId])

    // =================================
    // REFRESH PROJECT DOCUMENTS
    // =================================

    const refreshDocuments = async () => {

        try {

            const response = await API.get(
                `/projects/${id}/documents`
            )

            const documentList = Array.isArray(response.data)
                ? response.data
                : response.data.documents || []

            setDocuments(documentList)

        } catch (error) {

            console.error('Document refresh error:', error)

            toast.error(
                error.response?.data?.message ||
                'Unable to refresh project documents.'
            )

        }

    }

    // =================================
    // UPLOAD PROJECT DOCUMENTS
    // ADMIN ONLY - MULTIPLE FILES
    // =================================

    const handleDocumentUpload = async (event) => {

        event.preventDefault()

        if (!isAdmin) {

            toast.error('Only admins can upload project documents.')

            return

        }

        if (selectedFiles.length === 0) {

            toast.error('Please select at least one document.')

            return

        }

        if (selectedFiles.length > 10) {

            toast.error('You can upload a maximum of 10 files at once.')

            return

        }

        const oversizedFile = selectedFiles.find(
            file => file.size > 25 * 1024 * 1024
        )

        if (oversizedFile) {

            toast.error(
                `${oversizedFile.name} exceeds the 25 MB file size limit.`
            )

            return

        }

        try {

            setUploadingDocument(true)

            const formData = new FormData()

            selectedFiles.forEach(file => {
                formData.append('documents', file)
            })

            await API.post(
                `/projects/${id}/documents`,
                formData
            )

            const uploadedCount = selectedFiles.length

            setSelectedFiles([])

            const fileInput = window.document.getElementById(
                'project-document-input'
            )

            if (fileInput) {
                fileInput.value = ''
            }

            await refreshDocuments()

            toast.success(
                `${uploadedCount} project file(s) uploaded successfully.`
            )

        } catch (error) {

            console.error('Project document upload error:', error)

            toast.error(
                error.response?.data?.message ||
                'Unable to upload project documents.'
            )

        } finally {

            setUploadingDocument(false)

        }

    }

    // =================================
    // DOWNLOAD PROJECT DOCUMENT
    // ADMIN AND ASSIGNED USERS
    // =================================

    const handleDocumentDownload = async (fileDocument) => {

        try {

            setDownloadingDocumentId(fileDocument.id)

            const response = await API.get(
                `/projects/${id}/documents/${fileDocument.id}/download`,
                {
                    responseType: 'blob'
                }
            )

            const blob = new Blob([response.data], {
                type: fileDocument.mimeType || 'application/octet-stream'
            })

            const blobUrl = window.URL.createObjectURL(blob)

            const link = window.document.createElement('a')

            link.href = blobUrl
            link.download = fileDocument.originalName || 'project-document'

            window.document.body.appendChild(link)
            link.click()
            link.remove()

            window.setTimeout(() => {
                window.URL.revokeObjectURL(blobUrl)
            }, 1000)

        } catch (error) {

            console.error('Project document download error:', error)

            toast.error(
                'Unable to download this document. Please try again.'
            )

        } finally {

            setDownloadingDocumentId(null)

        }

    }

    // =================================
    // DELETE PROJECT DOCUMENT
    // ADMIN ONLY
    // =================================

    const confirmDeleteDocument = async () => {

        if (!documentToDelete || !isAdmin) {
            return
        }

        try {

            setDeletingDocument(true)

            await API.delete(
                `/projects/${id}/documents/${documentToDelete.id}`
            )

            setDocuments(prev =>
                prev.filter(
                    document =>
                        String(document.id) !== String(documentToDelete.id)
                )
            )

            toast.success('Project document deleted successfully.')

        } catch (error) {

            console.error('Project document deletion error:', error)

            toast.error(
                error.response?.data?.message ||
                'Unable to delete project document.'
            )

        } finally {

            setDeletingDocument(false)
            setDocumentToDelete(null)

        }

    }

    // =================================
    // TASK PERMISSION
    // =================================

    const canUpdateTask = (task) => {

        if (isAdmin) {
            return true
        }

        return task.assignedToIds.includes(currentUserId)

    }

    // =================================
    // UPDATE PROJECT
    // =================================

    const updateProject = async (changes) => {

        try {

            const response = await API.put(`/projects/${id}`, changes)

            const updatedData = response.data.project || response.data

            const updatedProject = {
                ...updatedData,
                id: updatedData._id || updatedData.id || id
            }

            setProjects(prev =>
                prev.map(p =>
                    String(p.id) === String(id)
                        ? { ...p, ...updatedProject }
                        : p
                )
            )

            setPageError('')

            return true

        } catch (err) {

            console.error('Project update error:', err)

            setPageError(
                err.response?.data?.message ||
                'Unable to update project.'
            )

            return false

        }

    }

    // =================================
    // EDIT PROJECT
    // =================================

    const handleSave = async () => {

        const name = editedName.trim()
        const description = editedDescription.trim()

        if (!name || !description || !editedDueDate) {

            setEditError(
                'Please enter a project name, description and due date.'
            )

            return

        }

        const isDuplicate = projects.some(
            p =>
                String(p.id) !== String(id) &&
                p.name.toLowerCase() === name.toLowerCase()
        )

        if (isDuplicate) {

            setEditError('A project with this name already exists.')

            return

        }

        setSaving(true)

        const success = await updateProject({
            name,
            description,
            dueDate: editedDueDate
        })

        setSaving(false)

        if (success) {

            setEditError('')
            setIsEditing(false)

            toast.success('Project updated successfully.')

        } else {

            setEditError('Unable to save project changes.')

        }

    }

    // =================================
    // UPDATE TASK STATUS
    // =================================

    const handleTaskStatusChange = async (taskId, newStatus) => {

        const selectedTask = projectTasks.find(
            task => String(task.id) === String(taskId)
        )

        if (!selectedTask || !canUpdateTask(selectedTask)) {

            toast.error('You are not assigned to this task.')

            return

        }

        try {

            setUpdatingTaskId(taskId)

            await API.put(
                `/tasks/${taskId}`,
                {
                    status: newStatus
                }
            )

            setProjectTasks(prev =>
                prev.map(task =>
                    String(task.id) === String(taskId)
                        ? { ...task, status: newStatus }
                        : task
                )
            )

            // Refresh project progress calculated by the backend
            const projectResponse = await API.get(`/projects/${id}`)

            const projectData =
                projectResponse.data.project || projectResponse.data

            const updatedProject = {
                ...projectData,
                id: projectData._id || projectData.id || id,
                progress: projectData.progress || 0,
                status: projectData.status || 'Pending'
            }

            setProjects(prev =>
                prev.map(p =>
                    String(p.id) === String(id)
                        ? updatedProject
                        : p
                )
            )

            toast.success('Task status and project progress updated.')

        } catch (error) {

            console.error('Project task status error:', error)

            toast.error(
                error.response?.data?.message ||
                'Unable to update task status.'
            )

        } finally {

            setUpdatingTaskId(null)

        }

    }

    // =================================
    // DELETE PROJECT
    // =================================

    const confirmDelete = async () => {

        try {

            await API.delete(`/projects/${id}`)

            setProjects(prev =>
                prev.filter(p => String(p.id) !== String(id))
            )

            setShowDeleteConfirm(false)

            toast.success('Project deleted successfully.')

            navigate('/projects')

        } catch (err) {

            console.error('Project deletion error:', err)

            setPageError(
                err.response?.data?.message ||
                'Unable to delete project.'
            )

            setShowDeleteConfirm(false)

        }

    }

    // =================================
    // LOADING SCREEN
    // =================================

    if (loading) {

        return (
            <div className="details-page">
                <p>Loading project details...</p>
            </div>
        )

    }

    // =================================
    // ACCESS DENIED SCREEN
    // =================================

    if (accessDenied) {

        return (

            <div className="details-page">

                <button
                    className="back-button"
                    onClick={() => navigate('/projects')}
                >
                    <ArrowLeft size={18} />
                    Back to Projects
                </button>

                <div
                    style={{
                        background: '#FFFFFF',
                        padding: '45px 25px',
                        marginTop: '25px',
                        borderRadius: '16px',
                        border: '1px solid #F1D5C8',
                        textAlign: 'center'
                    }}
                >

                    <ShieldAlert
                        size={55}
                        color="#DC2626"
                        style={{ marginBottom: '15px' }}
                    />

                    <h2 style={{ color: '#292524' }}>
                        Access Denied
                    </h2>

                    <p style={{
                        color: '#78716C',
                        margin: '12px 0 22px'
                    }}>
                        You are not assigned to this project.
                        You cannot view its details or tasks.
                    </p>

                    <button
                        className="back-button"
                        onClick={() => navigate('/projects')}
                    >
                        <ArrowLeft size={18} />
                        Return to Projects
                    </button>

                </div>

            </div>

        )

    }

    // =================================
    // OTHER PROJECT LOADING ERRORS
    // =================================

    if (projectLoadFailed) {

        return (

            <div className="details-page">

                <button
                    className="back-button"
                    onClick={() => navigate('/projects')}
                >
                    <ArrowLeft size={18} />
                    Back to Projects
                </button>

                <div style={{
                    background: '#FFFFFF',
                    padding: '30px',
                    marginTop: '25px',
                    borderRadius: '16px'
                }}>

                    <h2>Unable to load project</h2>

                    <p style={{ color: '#DC2626' }}>
                        {pageError}
                    </p>

                </div>

            </div>

        )

    }

    // =================================
    // PROJECT NOT FOUND
    // =================================

    if (!project) {

        return (

            <div className="details-page">

                <h2>Project details not available</h2>

                <button
                    className="back-button"
                    onClick={() => navigate('/projects')}
                >
                    <ArrowLeft size={18} />
                    Back to Projects
                </button>

            </div>

        )

    }

    const dueDate = project.dueDate
        ? new Date(project.dueDate).toLocaleDateString('en-IN')
        : 'Not set'

    const projectProgress = Math.min(
        100,
        Math.max(0, Number(project.progress) || 0)
    )

    // =================================
    // PROJECT DETAILS PAGE
    // =================================

    return (

        <div className="details-page">

            {/* Back Button */}
            <button
                className="back-button"
                onClick={() => navigate('/projects')}
            >
                <ArrowLeft size={18} />
                Back to Projects
            </button>

            {pageError && (
                <p style={{
                    color: '#DC2626',
                    fontSize: 14
                }}>
                    {pageError}
                </p>
            )}

            {/* Project Heading */}
            <div className="details-heading">

                <div>

                    <p className="details-label">
                        PROJECT OVERVIEW
                    </p>

                    <h1>{project.name}</h1>

                    <p className="details-description">
                        {project.description}
                    </p>

                    <p>
                        <strong>Due Date:</strong> {dueDate}
                    </p>

                    {isAdmin && (
                        <>

                            <button
                                className="edit-button"
                                onClick={() => {

                                    setEditedName(project.name)

                                    setEditedDescription(project.description)

                                    setEditedDueDate(
                                        project.dueDate
                                            ? new Date(project.dueDate)
                                                .toISOString()
                                                .slice(0, 10)
                                            : ''
                                    )

                                    setEditError('')
                                    setIsEditing(true)

                                }}
                            >
                                Edit Project
                            </button>

                            <button
                                className="delete-button"
                                onClick={() => setShowDeleteConfirm(true)}
                            >
                                Delete Project
                            </button>

                        </>
                    )}

                    {/* Edit Form */}
                    {isEditing && isAdmin && (

                        <div className="edit-form">

                            <h3>Edit Project</h3>

                            <input
                                type="text"
                                value={editedName}
                                onChange={e => {
                                    setEditedName(e.target.value)
                                    setEditError('')
                                }}
                                placeholder="Project Name"
                            />

                            <textarea
                                value={editedDescription}
                                onChange={e => {
                                    setEditedDescription(e.target.value)
                                    setEditError('')
                                }}
                                placeholder="Project Description"
                            />

                            <label htmlFor="edit-project-date">
                                Due Date
                            </label>

                            <input
                                id="edit-project-date"
                                type="date"
                                value={editedDueDate}
                                onChange={e => {
                                    setEditedDueDate(e.target.value)
                                    setEditError('')
                                }}
                            />

                            {editError && (
                                <p style={{
                                    color: '#DC2626',
                                    fontSize: 13,
                                    margin: 0
                                }}>
                                    {editError}
                                </p>
                            )}

                            <button
                                onClick={handleSave}
                                disabled={saving}
                            >
                                {saving ? 'Saving...' : 'Save Changes'}
                            </button>

                            <button
                                onClick={() => {
                                    setIsEditing(false)
                                    setEditError('')
                                }}
                                disabled={saving}
                            >
                                Cancel
                            </button>

                        </div>

                    )}

                </div>

                <div className="project-icon">
                    <FolderKanban size={32} />
                </div>

            </div>

            {/* Project Details Cards */}
            <div className="details-grid">

                <div className="details-card">

                    <div className="card-icon orange-icon">
                        <FolderKanban size={22} />
                    </div>

                    <p>Project Status</p>

                    <h3>{project.status}</h3>

                    <small>Automatically calculated from tasks</small>

                </div>

                <div className="details-card">

                    <div className="card-icon green-icon">
                        <CircleCheck size={22} />
                    </div>

                    <p>Completion</p>

                    <h3>{projectProgress}%</h3>

                </div>

                <div className="details-card">

                    <div className="card-icon blue-icon">
                        <ChartNoAxesColumnIncreasing size={22} />
                    </div>

                    <p>Project Progress</p>

                    <h3>
                        {projectProgress === 100
                            ? 'Completed'
                            : projectProgress > 0
                                ? 'Ongoing'
                                : 'Not Started'}
                    </h3>

                </div>

            </div>

            {/* Project Progress Section */}
            <div className="progress-card">

                <div className="progress-heading">

                    <div>
                        <h2>Project Progress</h2>
                        <p>Automatically calculated from completed tasks</p>
                    </div>

                    <h2 className="progress-number">
                        {projectProgress}%
                    </h2>

                </div>

                <div className="details-progress-bar">

                    <div
                        className="details-progress"
                        style={{
                            width: projectProgress + '%'
                        }}
                    ></div>

                </div>

                <div className="progress-footer">

                    <span>Task-based progress</span>

                    <span>
                        {projectProgress}% Completed
                    </span>

                </div>

            </div>

            {/* About Project */}
            <div className="details-card description-card">

                <h2>About This Project</h2>

                <p>{project.description}</p>

            </div>

            {/* =================================
                PROJECT DOCUMENTS
            ================================= */}

            <div className="project-documents-section">

                <div className="project-documents-heading">

                    <div>
                        <h2>
                            <FileText size={22} />
                            Project Documents
                        </h2>

                        <p>
                            Shared files and resources for {project.name}
                        </p>
                    </div>

                    <span>
                        {documents.length} Files
                    </span>

                </div>

                {/* Admin Upload Area */}
                {isAdmin && (

                    <form
                        className="document-upload-form"
                        onSubmit={handleDocumentUpload}
                    >

                        <div className="document-upload-info">

                            <Paperclip size={20} />

                            <div>
                                <h3>Upload Project Documents</h3>

                                <p>
                                    Select multiple files to share with assigned project members.
                                    Maximum 10 files, 25 MB per file.
                                </p>
                            </div>

                        </div>

                        <div className="document-upload-controls">

                            <input
                                id="project-document-input"
                                type="file"
                                multiple
                                onChange={e =>
                                    setSelectedFiles(
                                        Array.from(e.target.files || [])
                                    )
                                }
                                disabled={uploadingDocument}
                            />

                            <button
                                type="submit"
                                className="document-upload-button"
                                disabled={
                                    selectedFiles.length === 0 ||
                                    uploadingDocument
                                }
                            >
                                <Upload size={17} />

                                {uploadingDocument
                                    ? 'Uploading...'
                                    : 'Upload Documents'}
                            </button>

                        </div>

                        {selectedFiles.length > 0 && (

                            <div className="selected-document-name">

                                <p>
                                    <strong>
                                        {selectedFiles.length} file(s) selected
                                    </strong>
                                </p>

                                {selectedFiles.map((file, index) => (

                                    <p key={`${file.name}-${index}`}>
                                        {file.name} ({formatFileSize(file.size)})
                                    </p>

                                ))}

                            </div>

                        )}

                    </form>

                )}

                {/* Document List */}
                {documentsLoading ? (

                    <p className="documents-loading">
                        Loading project documents...
                    </p>

                ) : documents.length > 0 ? (

                    <div className="project-documents-list">

                        {documents.map(document => (

                            <div
                                className="project-document-card"
                                key={document.id}
                            >

                                <div className="project-document-icon">
                                    <FileText size={23} />
                                </div>

                                <div className="project-document-info">

                                    <h3 title={document.originalName}>
                                        {document.originalName}
                                    </h3>

                                    <p>
                                        Uploaded by {document.uploaderName || 'Project Admin'}
                                    </p>

                                    <div className="project-document-meta">

                                        <span>
                                            {formatFileSize(document.size)}
                                        </span>

                                        <span>
                                            {formatDate(document.createdAt)}
                                        </span>

                                    </div>

                                </div>

                                <div className="project-document-actions">

                                    <button
                                        type="button"
                                        className="document-download-button"
                                        onClick={() =>
                                            handleDocumentDownload(document)
                                        }
                                        disabled={
                                            downloadingDocumentId === document.id
                                        }
                                        title="Download document"
                                    >
                                        <Download size={17} />

                                        {downloadingDocumentId === document.id
                                            ? 'Downloading...'
                                            : 'Download'}
                                    </button>

                                    {isAdmin && (

                                        <button
                                            type="button"
                                            className="document-delete-button"
                                            onClick={() =>
                                                setDocumentToDelete(document)
                                            }
                                            title="Delete document"
                                        >
                                            <Trash2 size={17} />
                                        </button>

                                    )}

                                </div>

                            </div>

                        ))}

                    </div>

                ) : (

                    <div className="project-no-documents">

                        <FileText size={36} />

                        <h3>No Documents Yet</h3>

                        <p>
                            {isAdmin
                                ? 'Upload documents to share files with assigned project members.'
                                : 'No documents have been shared for this project yet.'}
                        </p>

                    </div>

                )}

            </div>

            {/* Project Tasks */}
            <div className="project-tasks-section">

                <div className="project-tasks-heading">

                    <div>
                        <h2>
                            <ListTodo size={22} />
                            Project Tasks
                        </h2>

                        <p>
                            Tasks created under {project.name}
                        </p>
                    </div>

                    <span>
                        {projectTasks.length} Tasks
                    </span>

                </div>

                {tasksLoading ? (

                    <p>Loading project tasks...</p>

                ) : projectTasks.length > 0 ? (

                    <div className="project-tasks-list">

                        {projectTasks.map(task => {

                            const canUpdate = canUpdateTask(task)

                            return (

                                <div
                                    className="project-task-card"
                                    key={task.id}
                                >

                                    <div className="project-task-main">

                                        <h3>{task.name}</h3>

                                        <p>
                                            {task.description ||
                                                'No task description available.'}
                                        </p>

                                        <div className="project-task-members">

                                            <Users size={15} />

                                            <span>
                                                {task.assignedTo.length > 0
                                                    ? task.assignedTo.join(', ')
                                                    : 'No members assigned'}
                                            </span>

                                        </div>

                                    </div>

                                    <div className="project-task-info">

                                        <span className={`priority ${toClassName(task.priority)}`}>
                                            {task.priority}
                                        </span>

                                        <span className="project-task-date">
                                            <Clock size={14} />
                                            {formatDate(task.dueDate)}
                                        </span>

                                        <select
                                            className={`task-status-select ${toClassName(task.status)}`}
                                            value={task.status}
                                            disabled={
                                                !canUpdate ||
                                                updatingTaskId === task.id
                                            }
                                            title={
                                                canUpdate
                                                    ? 'Update task status'
                                                    : 'You are not assigned to this task'
                                            }
                                            onChange={e =>
                                                handleTaskStatusChange(
                                                    task.id,
                                                    e.target.value
                                                )
                                            }
                                        >
                                            <option value="Pending">
                                                Not Started
                                            </option>

                                            <option value="In Progress">
                                                In Progress
                                            </option>

                                            <option value="Completed">
                                                Finished
                                            </option>

                                        </select>

                                    </div>

                                </div>

                            )

                        })}

                    </div>

                ) : (

                    <div className="project-no-tasks">

                        <ListTodo size={35} />

                        <h3>No Tasks Yet</h3>

                        <p>
                            There are no tasks assigned to this project yet.
                        </p>

                    </div>

                )}

            </div>

            {/* Delete Project Confirmation */}
            {isAdmin && (

                <ConfirmDialog
                    open={showDeleteConfirm}
                    title="Delete project?"
                    message={`"${project.name}" and all of its tasks will be permanently deleted.`}
                    confirmLabel="Delete"
                    danger
                    onConfirm={confirmDelete}
                    onCancel={() => setShowDeleteConfirm(false)}
                />

            )}

            {/* Delete Document Confirmation */}
            {isAdmin && (

                <ConfirmDialog
                    open={Boolean(documentToDelete)}
                    title="Delete document?"
                    message={
                        documentToDelete
                            ? `Are you sure you want to delete "${documentToDelete.originalName}"?`
                            : ''
                    }
                    confirmLabel={deletingDocument ? 'Deleting...' : 'Delete'}
                    danger
                    onConfirm={confirmDeleteDocument}
                    onCancel={() => {
                        if (!deletingDocument) {
                            setDocumentToDelete(null)
                        }
                    }}
                />

            )}

        </div>

    )

}

export default ProjectDetails
