import React, { useEffect, useState } from 'react'
import * as XLSX from 'xlsx'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

import {
    Plus,
    Search,
    ListTodo,
    Clock,
    CircleCheck,
    LoaderCircle,
    TrendingUp,
    ChevronDown,
    ChevronUp,
    GitBranch,
    ExternalLink
} from 'lucide-react'

import './Tasks.css'

import API from '../config/api'
import { useAuth } from '../Context/AuthContext'

import ConfirmDialog from '../Components/ConfirmDialog'
import EmptyState from '../Components/EmptyState'
import TaskAttachments from '../Components/TaskAttachments'
import TaskSubmissions from './TaskSubmissions'
import { useToast } from '../Components/Toast'

import {
    formatDate,
    fromFormDate,
    getDeadlineStatus,
    isValidFormDate,
    taskStatusLabel,
    toClassName,
    toFormDate
} from '../utils/format'

// Safely format dates specifically for Excel and PDF exports
const formatExportDueDate = value => {

    if (!value) return 'Not Set'

    let dateValue = value

    if (typeof value === 'object' && !(value instanceof Date)) {
        dateValue = value.$date || value.date || ''
    }

    if (!dateValue) return 'Not Set'

    let date

    if (typeof dateValue === 'string') {

        const dateMatch = dateValue.trim().match(
            /^(\d{4})-(\d{2})-(\d{2})/
        )

        if (dateMatch) {

            const year = Number(dateMatch[1])
            const month = Number(dateMatch[2])
            const day = Number(dateMatch[3])

            date = new Date(year, month - 1, day)

            if (
                date.getFullYear() !== year ||
                date.getMonth() !== month - 1 ||
                date.getDate() !== day
            ) {
                return 'Not Set'
            }

        } else {

            date = new Date(dateValue)
        }

    } else {

        date = new Date(dateValue)
    }

    if (Number.isNaN(date.getTime())) {
        return 'Not Set'
    }

    return date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    })
}

// Get a consistent ID from an object or string
const getId = value => {

    if (!value) return ''

    if (typeof value === 'object') {
        return String(value._id || value.id || '')
    }

    return String(value)
}

// Check whether a member belongs to a project
const isMemberAssignedToProject = (member, projectId) => {

    if (!member || !projectId) return false

    return (member.projects || []).some(project =>
        getId(project) === String(projectId)
    )
}

// Convert backend task into frontend format
function formatTask(task, projects = [], members = []) {

    const projectId = getId(task.project)

    const projectName =
        task.project?.name ||
        projects.find(project =>
            getId(project) === projectId
        )?.name ||
        ''

    const assignedUsers = Array.isArray(task.assignedTo)
        ? task.assignedTo
        : task.assignedTo
            ? [task.assignedTo]
            : []

    const assignedToIds = assignedUsers
        .map(member => getId(member))
        .filter(Boolean)

    const assignedToNames = assignedUsers.map(member => {

        if (typeof member === 'object') {

            return member.name ||
                members.find(item =>
                    getId(item) === getId(member)
                )?.name ||
                ''
        }

        return members.find(item =>
            getId(item) === getId(member)
        )?.name || ''

    }).filter(Boolean)

    return {
        id: getId(task),
        name: task.title || task.name || '',
        description: task.description || '',
        githubUrl: task.githubUrl || '',
        project: projectName,
        projectId,
        assignedTo: assignedToNames.join(', '),
        assignedToIds,
        assignedToNames,
        priority: task.priority,
        status: task.status,
        dueDate: task.dueDate,

        comments: (task.comments || []).map(comment => ({
            id: getId(comment),
            text: comment.text,
            authorName: comment.authorName,
            authorRole: comment.authorRole,
            date: comment.createdAt
                ? new Date(comment.createdAt).toLocaleString()
                : comment.date || ''
        })),

        activities: (task.activities || []).map(activity => ({
            id: getId(activity),
            action: activity.action,
            description: activity.description,
            actorName: activity.actorName,
            actorRole: activity.actorRole,
            oldStatus: activity.oldStatus || '',
            newStatus: activity.newStatus || '',
            date: activity.createdAt
                ? new Date(activity.createdAt).toLocaleString()
                : ''
        }))
    }
}

function Tasks({
    tasks,
    setTasks,
    projects = [],
    members = []
}) {
    const toast = useToast()
    const { user } = useAuth()

    const isAdmin = user?.role === 'admin'
    const currentUserId = getId(user)

    // Form States
    const [showForm, setShowForm] = useState(false)
    const [taskName, setTaskName] = useState('')
    const [taskProject, setTaskProject] = useState('')
    const [taskAssignedTo, setTaskAssignedTo] = useState([])
    const [taskDescription, setTaskDescription] = useState('')
    const [taskGithubUrl, setTaskGithubUrl] = useState('')
    const [taskPriority, setTaskPriority] = useState('Medium')
    const [taskDueDate, setTaskDueDate] = useState('')
    const [taskStatus, setTaskStatus] = useState('Pending')
    const [selectedAttachmentFiles, setSelectedAttachmentFiles] = useState([])
    const [saving, setSaving] = useState(false)

    // Filter States
    const [statusFilter, setStatusFilter] = useState('All')
    const [priorityFilter, setPriorityFilter] = useState('All')
    const [searchTerm, setSearchTerm] = useState('')
    const [dateFilter, setDateFilter] = useState('All')
    const [assignmentFilter, setAssignmentFilter] = useState('All')

    // Edit States
    const [isEditing, setIsEditing] = useState(false)
    const [editId, setEditId] = useState(null)

 // Inline Task Details State
const [expandedTaskId, setExpandedTaskId] = useState(null)

    // Comment State
    const [commentText, setCommentText] = useState('')
    const [savingComment, setSavingComment] = useState(false)

    // Sorting State
    const [sortBy, setSortBy] = useState('default')

    // Pagination
    const [currentPage, setCurrentPage] = useState(1)
    const tasksPerPage = 8

    // Delete State
    const [pendingDeleteId, setPendingDeleteId] = useState(null)

    // Members available for selected project
    // Existing assigned members remain visible while editing
    const availableMembers = members.filter(member => {

        const memberId = getId(member)

        const belongsToProject = isMemberAssignedToProject(
            member,
            taskProject
        )

        const alreadyAssigned = taskAssignedTo.some(id =>
            String(id) === memberId
        )

        return belongsToProject || (isEditing && alreadyAssigned)
    })

    // Export Tasks to Excel
    const handleExportExcel = () => {

        if (sortedTasks.length === 0) {
            toast.error('No tasks available to export.')
            return
        }

        const excelData = sortedTasks.map(task => ({
            'Task Name': task.name,
            'Project': task.project,
            'Assigned To': task.assignedTo || 'Not Assigned',
            'Description': task.description || 'No Description',
            'Priority': task.priority,
            'Status': taskStatusLabel(task.status),
            'Due Date': formatExportDueDate(task.dueDate),
            'Deadline': getDeadlineStatus(task.dueDate, task.status)
        }))

        const worksheet = XLSX.utils.json_to_sheet(excelData)
        const workbook = XLSX.utils.book_new()

        XLSX.utils.book_append_sheet(workbook, worksheet, 'Tasks')
        XLSX.writeFile(workbook, 'ProjeX_Task_Report.xlsx')

        toast.success('Excel report downloaded successfully.')
    }

    // Export Tasks to PDF
    const handleExportPDF = () => {

        if (sortedTasks.length === 0) {
            toast.error('No tasks available to export.')
            return
        }

        const doc = new jsPDF('landscape')

        doc.setFontSize(18)
        doc.text('ProjeX - Task Report', 14, 18)

        doc.setFontSize(10)
        doc.text(
            `Generated: ${new Date().toLocaleDateString()}`,
            14,
            26
        )

        const tableData = sortedTasks.map(task => [
            task.name,
            task.project,
            task.assignedTo || 'Not Assigned',
            task.description || 'No Description',
            task.priority,
            taskStatusLabel(task.status),
            formatExportDueDate(task.dueDate),
            getDeadlineStatus(task.dueDate, task.status)
        ])

        autoTable(doc, {
            startY: 32,
            head: [[
                'Task Name',
                'Project',
                'Assigned To',
                'Description',
                'Priority',
                'Status',
                'Due Date',
                'Deadline'
            ]],
            body: tableData,
            styles: {
                fontSize: 8,
                cellPadding: 3,
                overflow: 'linebreak'
            },
            headStyles: {
                fillColor: [234, 88, 12]
            },
            columnStyles: {
                3: {
                    cellWidth: 55
                }
            },
            margin: {
                left: 14,
                right: 14
            }
        })

        doc.save('ProjeX_Task_Report.pdf')

        toast.success('PDF report downloaded successfully.')
    }

    // Load tasks from MongoDB
    useEffect(() => {

        const fetchTasks = async () => {

            try {

                const response = await API.get('/tasks')

                const formattedTasks = response.data.map(task =>
                    formatTask(task, projects, members)
                )

                setTasks(formattedTasks)

            } catch (error) {

                console.error('Task loading error:', error)

                toast.error(
                    error.response?.data?.message ||
                    'Failed to load tasks.'
                )
            }
        }

        fetchTasks()

    }, [setTasks, projects, members])

    // Task Completion Percentage
    const completedTasks = tasks.filter(
        task => task.status === 'Completed'
    ).length

    const completionPercentage = tasks.length === 0
        ? 0
        : Math.round((completedTasks / tasks.length) * 100)

    // Reset Form
    const resetForm = () => {

        setTaskName('')
        setTaskProject('')
        setTaskAssignedTo([])
        setTaskDescription('')
        setTaskGithubUrl('')
        setTaskPriority('Medium')
        setTaskDueDate('')
        setTaskStatus('Pending')
        setSelectedAttachmentFiles([])

        setShowForm(false)
        setIsEditing(false)
        setEditId(null)
    }

    // Validate Form
    const validateTaskForm = () => {

        if (
            !taskName.trim() ||
            !taskProject ||
            !taskDueDate.trim()
        ) {
            toast.error('Please enter the task name, project and due date.')
            return false
        }

        if (!isValidFormDate(taskDueDate)) {
            toast.error('Please enter a valid date in DD/MM/YY format.')
            return false
        }

        const invalidMember = taskAssignedTo.some(memberId => {

            const member = members.find(item =>
                getId(item) === String(memberId)
            )

            return !member ||
                !isMemberAssignedToProject(member, taskProject)
        })

        if (invalidMember) {
            toast.error('One or more selected members are not assigned to this project.')
            return false
        }

        return true
    }

    // Add New Task
    const handleAddTask = async (e) => {

        e.preventDefault()

        if (!isAdmin) {
            toast.error('Only admins can create tasks.')
            return
        }

        if (!validateTaskForm()) return

        try {

            setSaving(true)

            const response = await API.post('/tasks', {
                title: taskName.trim(),
                description: taskDescription.trim(),
                project: taskProject,
                assignedTo: taskAssignedTo,
                priority: taskPriority,
                status: taskStatus,
              dueDate: fromFormDate(taskDueDate),
githubUrl: taskGithubUrl.trim()
            })

            const savedTask = response.data.task || response.data

            let attachmentUploadFailed = false

            if (selectedAttachmentFiles.length > 0) {

                try {

                    const formData = new FormData()

                    selectedAttachmentFiles.forEach(file => {
                        formData.append('attachments', file)
                    })

                    await API.post(
                        `/tasks/${getId(savedTask)}/attachments`,
                        formData,
                        {
                            headers: {
                                'Content-Type': 'multipart/form-data'
                            }
                        }
                    )

                } catch (attachmentError) {

                    attachmentUploadFailed = true
                    console.error('Task attachment upload error:', attachmentError)
                }
            }

            const formattedTask = formatTask(
                savedTask,
                projects,
                members
            )

            setTasks(prevTasks => [
                ...prevTasks,
                formattedTask
            ])

            if (attachmentUploadFailed) {

                toast.error(
                    'Task created, but attachment upload failed. You can upload files from Task Details.'
                )

            } else {

                toast.success(
                    `Task "${formattedTask.name}" created successfully.`
                )
            }

            resetForm()

        } catch (error) {

            console.error('Create task error:', error)

            toast.error(
                error.response?.data?.message ||
                'Failed to create task.'
            )

        } finally {

            setSaving(false)
        }
    }

    // Open Edit Form
    const handleEditTask = (task) => {

        if (!task || !isAdmin) return

        setTaskName(task.name || '')
        setTaskProject(String(task.projectId || ''))

        setTaskAssignedTo(
            (task.assignedToIds || []).map(id => String(id))
        )

        setTaskDescription(task.description || '')
        setTaskGithubUrl(task.githubUrl || '')
        setTaskPriority(task.priority || 'Medium')
        setTaskDueDate(toFormDate(task.dueDate))
        setTaskStatus(task.status || 'Pending')

        setSelectedAttachmentFiles([])
        setEditId(task.id)
        setIsEditing(true)
        setShowForm(true)

        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        })
    }

    // Add or remove a member from task assignment
    const handleMemberToggle = memberId => {

        const id = String(memberId)

        setTaskAssignedTo(prev => {

            if (prev.some(existingId => String(existingId) === id)) {
                return prev.filter(existingId =>
                    String(existingId) !== id
                )
            }

            return [...prev, id]
        })
    }

    // Update Task
    const handleUpdateTask = async (e) => {

        e.preventDefault()

        if (!isAdmin) return
        if (!validateTaskForm()) return

        try {

            setSaving(true)

            const response = await API.put(
                `/tasks/${editId}`,
                {
                    title: taskName.trim(),
                    description: taskDescription.trim(),
                    project: taskProject,
                    assignedTo: taskAssignedTo,
                    priority: taskPriority,
                    status: taskStatus,
                   dueDate: fromFormDate(taskDueDate),
githubUrl: taskGithubUrl.trim()
                }
            )

            const updatedTask = response.data.task || response.data

            let attachmentUploadFailed = false

            if (selectedAttachmentFiles.length > 0) {

                try {

                    const formData = new FormData()

                    selectedAttachmentFiles.forEach(file => {
                        formData.append('attachments', file)
                    })

                    await API.post(
                        `/tasks/${editId}/attachments`,
                        formData,
                        {
                            headers: {
                                'Content-Type': 'multipart/form-data'
                            }
                        }
                    )

                } catch (attachmentError) {

                    attachmentUploadFailed = true
                    console.error('Task attachment upload error:', attachmentError)
                }
            }

            const formattedTask = formatTask(
                updatedTask,
                projects,
                members
            )

            setTasks(prevTasks =>
                prevTasks.map(task =>
                    String(task.id) === String(editId)
                        ? formattedTask
                        : task
                )
            )

           if (String(expandedTaskId) === String(editId)) {
    setExpandedTaskId(formattedTask.id)
}

            if (attachmentUploadFailed) {

                toast.error(
                    'Task updated, but attachment upload failed. You can upload files from Task Details.'
                )

            } else {

                toast.success('Task updated successfully.')
            }

            resetForm()

        } catch (error) {

            console.error('Update task error:', error)

            toast.error(
                error.response?.data?.message ||
                'Failed to update task.'
            )

        } finally {

            setSaving(false)
        }
    }

   // Expand or collapse task details
const handleViewTask = (task) => {
    setExpandedTaskId(prev =>
        String(prev) === String(task.id) ? null : task.id
    )

    setCommentText('')
}

// Close expanded task details
const handleCloseDetails = () => {
    setExpandedTaskId(null)
    setCommentText('')
}
    
   // Add Task Comment
const handleAddComment = async (e, task) => {

    e.preventDefault()

    if (!commentText.trim() || !task) return

    try {

        setSavingComment(true)

        await API.post(
            `/tasks/${task.id}/comments`,
            {
                text: commentText.trim()
            }
        )

        const response = await API.get(
            `/tasks/${task.id}`
        )

        const formattedTask = formatTask(
            response.data.task || response.data,
            projects,
            members
        )

        setTasks(prevTasks =>
            prevTasks.map(item =>
                String(item.id) === String(formattedTask.id)
                    ? formattedTask
                    : item
            )
        )

        setCommentText('')

        toast.success('Comment added successfully.')

    } catch (error) {

        console.error('Add comment error:', error)

        toast.error(
            error.response?.data?.message ||
            'Could not add comment.'
        )

    } finally {

        setSavingComment(false)
    }
}
    // Request Delete
    const requestDeleteTask = (taskId) => {

        if (!isAdmin) return

        setPendingDeleteId(taskId)
    }

    // Delete Task
    const confirmDeleteTask = async () => {

        if (!pendingDeleteId || !isAdmin) return

        try {

            await API.delete(`/tasks/${pendingDeleteId}`)

            setTasks(prevTasks =>
                prevTasks.filter(task =>
                   String(task.id) !== String(pendingDeleteId)
                )
            )

           if (String(expandedTaskId) === String(pendingDeleteId)) {
    handleCloseDetails()
}

            toast.success('Task deleted successfully.')

        } catch (error) {

            console.error('Delete task error:', error)

            toast.error(
                error.response?.data?.message ||
                'Could not delete task.'
            )

        } finally {

            setPendingDeleteId(null)
        }
    }

    // Quick Status Update
    const handleStatusChange = async (taskId, newStatus) => {

        const task = tasks.find(item =>
            String(item.id) === String(taskId)
        )

        if (!task) return

        const isAssignedUser =
            task.assignedToIds?.some(id =>
                String(id) === String(currentUserId)
            )

        if (!isAdmin && !isAssignedUser) {
            toast.error('You can only update tasks assigned to you.')
            return
        }

        try {

            await API.put(
                `/tasks/${taskId}`,
                {
                    status: newStatus
                }
            )

            setTasks(prevTasks =>
                prevTasks.map(item =>
                    String(item.id) === String(taskId)
                        ? { ...item, status: newStatus }
                        : item
                )
            )

            if (String(expandedTaskId) === String(taskId)) {

                const response = await API.get(`/tasks/${taskId}`)

                const formattedTask = formatTask(
                    response.data.task || response.data,
                    projects,
                    members
                )

                

                setTasks(prevTasks =>
                    prevTasks.map(item =>
                        String(item.id) === String(taskId)
                            ? formattedTask
                            : item
                    )
                )
            }

            toast.success('Task status updated.')

        } catch (error) {

            console.error('Status update error:', error)

            toast.error(
                error.response?.data?.message ||
                'Could not update task status.'
            )
        }
    }

    // Search and Filter Tasks
    const filteredTasks = tasks.filter(task => {

        const search = searchTerm.toLowerCase().trim()

        const matchesSearch =
            task.name?.toLowerCase().includes(search) ||
            task.project?.toLowerCase().includes(search) ||
            task.assignedTo?.toLowerCase().includes(search) ||
            task.description?.toLowerCase().includes(search)

        const matchesStatus =
            statusFilter === 'All' ||
            task.status === statusFilter

        const matchesPriority =
            priorityFilter === 'All' ||
            task.priority === priorityFilter

        const deadlineStatus = getDeadlineStatus(
            task.dueDate,
            task.status
        )

        const matchesDate =
            dateFilter === 'All' ||
            deadlineStatus === dateFilter

        const assignedCount = (task.assignedToIds || []).length

        const matchesAssignment =
            assignmentFilter === 'All' ||
            (assignmentFilter === 'Unassigned'
                ? assignedCount === 0
                : assignedCount > 0)

        return (
            matchesSearch &&
            matchesStatus &&
            matchesPriority &&
            matchesDate &&
            matchesAssignment
        )
    })

    // Sort Tasks
    const sortedTasks = [...filteredTasks].sort((a, b) => {

        if (sortBy === 'dueDate') {
            return new Date(a.dueDate) - new Date(b.dueDate)
        }

        if (sortBy === 'priority') {

            const priorityOrder = {
                High: 3,
                Medium: 2,
                Low: 1
            }

            return priorityOrder[b.priority] - priorityOrder[a.priority]
        }

        if (sortBy === 'name') {
            return a.name.localeCompare(b.name)
        }

        return 0
    })

    // Pagination
    const totalPages = Math.ceil(sortedTasks.length / tasksPerPage)

    const paginatedTasks = sortedTasks.slice(
        (currentPage - 1) * tasksPerPage,
        currentPage * tasksPerPage
    )

    // Reset pagination whenever filters or sorting change
    useEffect(() => {
        setCurrentPage(1)
    }, [
        searchTerm,
        statusFilter,
        priorityFilter,
        dateFilter,
        assignmentFilter,
        sortBy
    ])

    // Task Notifications
    const taskAlerts = tasks.filter(task => {

        const deadlineStatus = getDeadlineStatus(
            task.dueDate,
            task.status
        )

        return (
            deadlineStatus === 'Overdue' ||
            deadlineStatus === 'Due Soon'
        )
    })

    return (

        <div className="tasks-page">

            {/* Heading */}
            <div className="tasks-heading">

                <div>
                    <h1>Tasks</h1>
                    <p>Manage and track your tasks here.</p>
                </div>

                {isAdmin && (

                    <button
                        type="button"
                        className="add-task-button"
                        onClick={() => {
                            resetForm()
                            setShowForm(true)
                        }}
                    >
                        <Plus size={18} />
                        Add New Task
                    </button>
                )}

            </div>

            {/* Add / Edit Task Form */}
            {isAdmin && showForm && (

                <form
                    className="task-form"
                    onSubmit={isEditing ? handleUpdateTask : handleAddTask}
                >

                    <h2>
                        {isEditing ? 'Edit Task' : 'Create New Task'}
                    </h2>

                    <input
                        type="text"
                        placeholder="Task Name"
                        value={taskName}
                        onChange={e => setTaskName(e.target.value)}
                        required
                    />

                    <select
                        value={taskProject}
                        onChange={e => {

                            const newProjectId = e.target.value

                            setTaskProject(newProjectId)

                            const validMemberIds = members
                                .filter(member =>
                                    isMemberAssignedToProject(member, newProjectId)
                                )
                                .map(member => getId(member))

                            setTaskAssignedTo(prev =>
                                prev.filter(id =>
                                    validMemberIds.includes(String(id))
                                )
                            )
                        }}
                        required
                    >

                        <option value="">Select Project</option>

                        {projects.map(project => (

                            <option
                                key={getId(project)}
                                value={getId(project)}
                            >
                                {project.name}
                            </option>
                        ))}

                    </select>

                    {/* Multiple Member Assignment */}
                    <div className="form-group task-member-assignment">

                        <label>
                            Assign Team Members
                        </label>

                        {!taskProject ? (

                            <p className="task-member-empty">
                                Please select a project first.
                            </p>

                        ) : availableMembers.length === 0 ? (

                            <p className="task-member-empty">
                                No team members are assigned to this project.
                                Assign members to this project from Team Members first.
                            </p>

                        ) : (

                            <div className="task-member-checkbox-list">

                                {availableMembers.map(member => {

                                    const memberId = getId(member)

                                    const isSelected = taskAssignedTo.some(id =>
                                        String(id) === memberId
                                    )

                                    return (

                                        <label
                                            key={memberId}
                                            className={`task-member-checkbox ${isSelected ? 'selected' : ''}`}
                                        >

                                            <input
                                                type="checkbox"
                                                checked={isSelected}
                                                onChange={() => handleMemberToggle(memberId)}
                                            />

                                            <span>
                                                {member.name || member.email || 'Unnamed Member'}
                                            </span>

                                        </label>
                                    )
                                })}

                            </div>
                        )}

                        <small>
                            Click the checkbox beside each member to assign or remove them.
                        </small>

                        <small>
                            {taskAssignedTo.length} member(s) selected.
                        </small>

                    </div>

                    <select
                        value={taskPriority}
                        onChange={e => setTaskPriority(e.target.value)}
                    >
                        <option value="Low">Low Priority</option>
                        <option value="Medium">Medium Priority</option>
                        <option value="High">High Priority</option>
                    </select>

                    {/* Due Date */}
                    <div className="task-date-field">

                        <label htmlFor="taskDueDate">
                            Due Date (DD/MM/YY)
                        </label>

                        <input
                            id="taskDueDate"
                            type="text"
                            placeholder="DD/MM/YY"
                            value={taskDueDate}
                            onChange={e => setTaskDueDate(e.target.value)}
                            maxLength={8}
                            required
                        />

                    </div>

                    {/* Task Description */}
                    <div className="task-description-field">

                        <label htmlFor="taskDescription">
                            Task Description
                        </label>

                        <textarea
                            id="taskDescription"
                            placeholder="Describe what needs to be completed, the expected result, and any important instructions..."
                            value={taskDescription}
                            onChange={e => setTaskDescription(e.target.value)}
                            rows="4"
                        />

                        <small>
                            Add details to help team members understand this task.
                        </small>

                    </div>
{/* Admin GitHub Repository URL */}
<div className="task-description-field">

    <label htmlFor="taskGithubUrl">
        GitHub Repository URL (Optional)
    </label>

    <input
        id="taskGithubUrl"
        type="url"
        placeholder="https://github.com/username/repository"
        value={taskGithubUrl}
        onChange={e => setTaskGithubUrl(e.target.value)}
    />

    <small>
        Add the GitHub repository that team members should use for this task.
    </small>

</div>
                    
{/* Task Attachments */}
<div className="task-description-field">

    <label htmlFor="newTaskAttachments">
        Task Attachments (Optional)
    </label>

    <input
        id="newTaskAttachments"
        type="file"
        multiple
        accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.md,.rtf,.jpg,.jpeg,.png,.gif,.webp,.zip,.rar,.7z,.js,.jsx,.ts,.tsx,.html,.css,.scss,.json,.py,.java,.c,.cpp,.h,.cs,.php,.sql,.xml,.yml,.yaml,.sh"
        onChange={e => {

            const files = Array.from(e.target.files || [])

            if (files.length > 10) {
                toast.error('You can select a maximum of 10 files.')
                e.target.value = ''
                setSelectedAttachmentFiles([])
                return
            }

            const maxSize = 25 * 1024 * 1024

            const oversizedFile = files.find(
                file => file.size > maxSize
            )

            if (oversizedFile) {
                toast.error('Each file must be 25 MB or smaller.')
                e.target.value = ''
                setSelectedAttachmentFiles([])
                return
            }

            setSelectedAttachmentFiles(files)
        }}
    />

    {selectedAttachmentFiles.length > 0 && (
        <small>
            {selectedAttachmentFiles.length} file(s) selected:
            {' '}
            {selectedAttachmentFiles.map(file => file.name).join(', ')}
        </small>
    )}

    <small>
        You can attach up to 10 files. Each file must be 25 MB or smaller.
    </small>

</div>


                    <select
                        value={taskStatus}
                        onChange={e => setTaskStatus(e.target.value)}
                    >
                        <option value="Pending">Not Started</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Completed">Finished</option>
                    </select>

                    <button
                        type="submit"
                        disabled={saving}
                    >
                        {saving
                            ? 'Saving...'
                            : isEditing
                                ? 'Update Task'
                                : 'Create Task'}
                    </button>

                    <button
                        type="button"
                        onClick={resetForm}
                        disabled={saving}
                    >
                        Cancel
                    </button>

                </form>
            )}

            {/* Overview Cards */}
            <div className="task-stats">

                <div className="task-stat-card">
                    <ListTodo size={24} />
                    <p>Total Tasks</p>
                    <h2>{tasks.length}</h2>
                </div>

                <div className="task-stat-card">
                    <Clock size={24} />
                    <p>Not Started</p>
                    <h2>
                        {tasks.filter(task => task.status === 'Pending').length}
                    </h2>
                </div>

                <div className="task-stat-card">
                    <LoaderCircle size={24} />
                    <p>In Progress</p>
                    <h2>
                        {tasks.filter(task => task.status === 'In Progress').length}
                    </h2>
                </div>

                <div className="task-stat-card">
                    <CircleCheck size={24} />
                    <p>Finished</p>
                    <h2>{completedTasks}</h2>
                </div>

            </div>

            {/* Task Completion Progress */}
            <div className="task-progress-card">

                <div className="task-progress-heading">

                    <div>
                        <TrendingUp size={22} />
                        <h3>Task Completion Progress</h3>
                    </div>

                    <h2>{completionPercentage}%</h2>

                </div>

                <div className="task-progress-track">
                    <div
                        className="task-progress-fill"
                        style={{ width: `${completionPercentage}%` }}
                    ></div>
                </div>

                <p>
                    {completedTasks} of {tasks.length} tasks finished
                </p>

            </div>

            {/* Task Notifications */}
            <div className="task-notifications">

                <div className="task-notifications-heading">
                    <h3>Task Notifications</h3>
                    <span>{taskAlerts.length} Alerts</span>
                </div>

                {taskAlerts.length > 0 ? (

                    taskAlerts.map(task => {

                        const alertStatus = getDeadlineStatus(
                            task.dueDate,
                            task.status
                        )

                        return (

                            <div
                                className={`task-alert ${toClassName(alertStatus)}`}
                                key={task.id}
                            >

                                <div>
                                    <strong>{task.name}</strong>
                                    <p>{task.project}</p>
                                </div>

                                <span>{alertStatus}</span>

                            </div>
                        )
                    })

                ) : (

                    <p className="no-task-alerts">
                        No pending deadline alerts. All good!
                    </p>
                )}

            </div>

            {/* Separate Task Details Section */}
            <div className="task-details-section">

                <div className="task-details-section-heading">
                    <div>
                        <h2>Task Details</h2>
                        <p>
                            {isAdmin
                                ? 'Review task information and assigned team members.'
                                : 'View your assigned tasks and their instructions.'}
                        </p>
                    </div>

                    <span>{sortedTasks.length} Tasks</span>
                </div>

                {paginatedTasks.length > 0 ? (

                    <div className="task-details-card-grid">

                        {paginatedTasks.map(task => {

                            const deadlineStatus = getDeadlineStatus(
                                task.dueDate,
                                task.status
                            )

                            return (

                                <div
                                    className="task-overview-card"
                                    key={task.id}
                                >

                                    <div className="task-overview-card-top">

                                        <div>
                                            <h3>{task.name}</h3>
                                            <p>{task.project || 'No project'}</p>
                                        </div>

                                        <span className={`priority ${toClassName(task.priority)}`}>
                                            {task.priority}
                                        </span>

                                    </div>

                                    <div className="task-overview-description">
                                        <span>Task Instructions</span>
                                        <p>
                                            {task.description ||
                                                'No task description provided.'}
                                        </p>
                                    </div>

                                    <div className="task-overview-info">

                                        {isAdmin && (
                                            <div>
                                                <span>Assigned Team Members</span>
                                                <strong>
                                                    {task.assignedTo || 'Not Assigned'}
                                                </strong>
                                            </div>
                                        )}

                                        <div>
                                            <span>Due Date</span>
                                            <strong>{formatDate(task.dueDate)}</strong>
                                        </div>

                                        <div>
                                            <span>Deadline</span>
                                            <strong className={`deadline-status ${toClassName(deadlineStatus)}`}>
                                                {deadlineStatus}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Task Status</span>

                                            <select
                                                className={`task-status-select ${toClassName(task.status)}`}
                                                value={task.status}
                                                onChange={e =>
                                                    handleStatusChange(
                                                        task.id,
                                                        e.target.value
                                                    )
                                                }
                                            >
                                                <option value="Pending">Not Started</option>
                                                <option value="In Progress">In Progress</option>
                                                <option value="Completed">Finished</option>
                                            </select>
                                        </div>

                                    </div>

                                    <div className="task-overview-card-footer">

    <span>
        {isAdmin
            ? 'Administrator View'
            : 'Your Assigned Task'}
    </span>

    <div className="task-card-actions">

        <button
            type="button"
            className="task-view-details-button"
            onClick={() => handleViewTask(task)}
        >
            {String(expandedTaskId) === String(task.id)
                ? 'Hide Full Details'
                : 'View Full Details'}

            {String(expandedTaskId) === String(task.id)
                ? <ChevronUp size={16} />
                : <ChevronDown size={16} />}
        </button>

        {isAdmin && (
            <button
                type="button"
                onClick={() => handleEditTask(task)}
            >
                Edit Task
            </button>
        )}

    </div>

</div>

{/* Expanded Inline Task Details */}
{String(expandedTaskId) === String(task.id) && (

    <div className="task-inline-details">

        <div className="task-details-heading">
            <div>
                <h2>Complete Task Details</h2>
                <p>View all information about this task.</p>
            </div>
        </div>

        <div className="task-details-content">

            <div className="task-details-item">
                <span>Task Name</span>
                <strong>{task.name}</strong>
            </div>

            <div className="task-details-item">
                <span>Project</span>
                <strong>{task.project || 'No Project'}</strong>
            </div>

            <div className="task-details-item">
                <span>Assigned To</span>
                <strong>{task.assignedTo || 'Not Assigned'}</strong>
            </div>

            <div className="task-details-item">
                <span>Description</span>
                <p>{task.description || 'No description added.'}</p>
            </div>
{/* Admin GitHub Repository */}
<div className="task-details-item task-github-repository">

    <span>Admin GitHub Repository</span>

    {task.githubUrl ? (

        <a
            href={task.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
        >
           <GitBranch size={16} />
            Open Task Repository
            <ExternalLink size={15} />
        </a>

    ) : (

        <p>No repository link added.</p>

    )}

</div>
            <TaskAttachments taskId={task.id} />

            <TaskSubmissions taskId={task.id} />

            <div className="task-details-grid">

                <div className="task-details-item">
                    <span>Priority</span>
                    <strong className={`priority ${toClassName(task.priority)}`}>
                        {task.priority}
                    </strong>
                </div>

                <div className="task-details-item">
                    <span>Due Date</span>
                    <strong>{formatDate(task.dueDate)}</strong>
                </div>

                <div className="task-details-item">
                    <span>Status</span>
                    <strong>{taskStatusLabel(task.status)}</strong>
                </div>

                <div className="task-details-item">
                    <span>Deadline</span>
                    <strong>
                        {getDeadlineStatus(task.dueDate, task.status)}
                    </strong>
                </div>

            </div>

            {/* Activity Timeline */}
            <div className="task-activity">

                <div className="task-activity-heading">
                    <h3>Activity Timeline</h3>
                    <span>{task.activities?.length || 0} Activities</span>
                </div>

                <div className="task-activity-list">

                    {task.activities?.length > 0 ? (

                        [...task.activities].reverse().map(activity => (

                            <div
                                className="task-activity-item"
                                key={activity.id}
                            >

                                <div className="task-activity-dot"></div>

                                <div className="task-activity-info">

                                    <strong>{activity.description}</strong>

                                    {activity.action === 'status_changed' && (
                                        <p>
                                            {taskStatusLabel(activity.oldStatus)}
                                            {' → '}
                                            {taskStatusLabel(activity.newStatus)}
                                        </p>
                                    )}

                                    <small>
                                        {activity.actorName}
                                        {activity.actorRole
                                            ? ` · ${activity.actorRole}`
                                            : ''}
                                        {activity.date
                                            ? ` · ${activity.date}`
                                            : ''}
                                    </small>

                                </div>

                            </div>
                        ))

                    ) : (

                        <p className="no-activity">
                            No activity recorded yet.
                        </p>

                    )}

                </div>

            </div>

            {/* Task Comments */}
            <div className="task-comments">

                <div className="task-comments-heading">
                    <h3>Comments</h3>
                    <span>{task.comments?.length || 0} Comments</span>
                </div>

                <div className="task-comments-list">

                    {task.comments?.length > 0 ? (

                        task.comments.map(comment => (

                            <div
                                className="task-comment-item"
                                key={comment.id}
                            >

                                <p>{comment.text}</p>

                                <small>
                                    {comment.authorName
                                        ? `${comment.authorName} · `
                                        : ''}
                                    {comment.date}
                                </small>

                            </div>
                        ))

                    ) : (

                        <p className="no-comments">
                            No comments yet. Be the first to comment!
                        </p>

                    )}

                </div>

                <form
                    className="task-comment-form"
                    onSubmit={e => handleAddComment(e, task)}
                >

                    <textarea
                        placeholder="Write a comment..."
                        value={commentText}
                        onChange={e => setCommentText(e.target.value)}
                        rows="3"
                    />

                    <button
                        type="submit"
                        disabled={savingComment || !commentText.trim()}
                    >
                        {savingComment ? 'Posting...' : 'Post Comment'}
                    </button>

                </form>

            </div>

        </div>

        <div className="task-details-footer">

            <button
                type="button"
                onClick={handleCloseDetails}
            >
                Close Details
            </button>

        </div>

    </div>
)}

                                </div>
                            )
                        })}

                    </div>

                ) : (

                    <p className="task-details-section-empty">
                        No task details available.
                    </p>

                )}

            </div>


            {/* Tasks List */}
            <div className="tasks-list-card">

                <div className="tasks-list-heading">

                    <div className="tasks-title-actions">

                        <h2>All Tasks</h2>

                        {isAdmin && (
                            <div className="task-export-buttons">

                                <button
                                    type="button"
                                    onClick={handleExportExcel}
                                >
                                    Export Excel
                                </button>

                                <button
                                    type="button"
                                    onClick={handleExportPDF}
                                >
                                    Export PDF
                                </button>

                            </div>
                        )}

                    </div>

                    {/* Search and Filters */}
                    <div className="task-filters">

                        <select
                            className="task-filter-select"
                            value={statusFilter}
                            onChange={e => setStatusFilter(e.target.value)}
                        >
                            <option value="All">All Tasks</option>
                            <option value="Pending">Not Started</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Completed">Finished</option>
                        </select>

                        <select
                            className="task-filter-select"
                            value={priorityFilter}
                            onChange={e => setPriorityFilter(e.target.value)}
                        >
                            <option value="All">All Priorities</option>
                            <option value="High">High</option>
                            <option value="Medium">Medium</option>
                            <option value="Low">Low</option>
                        </select>

                        <select
                            className="task-filter-select"
                            value={dateFilter}
                            onChange={e => setDateFilter(e.target.value)}
                        >
                            <option value="All">All Deadlines</option>
                            <option value="Overdue">Overdue</option>
                            <option value="Due Soon">Due Soon</option>
                            <option value="On Track">On Track</option>
                            <option value="Completed">Completed</option>
                        </select>

                        {isAdmin && (
                            <select
                                className="task-filter-select"
                                value={assignmentFilter}
                                onChange={e => setAssignmentFilter(e.target.value)}
                            >
                                <option value="All">All Assignments</option>
                                <option value="Assigned">Assigned</option>
                                <option value="Unassigned">Unassigned</option>
                            </select>
                        )}

                        <button
                            type="button"
                            className="clear-filters-button"
                            onClick={() => {
                                setStatusFilter('All')
                                setPriorityFilter('All')
                                setDateFilter('All')
                                setAssignmentFilter('All')
                                setSearchTerm('')
                                setSortBy('default')
                            }}
                        >
                            Clear Filters
                        </button>

                        <select
                            className="task-filter-select"
                            value={sortBy}
                            onChange={e => setSortBy(e.target.value)}
                        >
                            <option value="default">Default Order</option>
                            <option value="dueDate">Due Date: Earliest First</option>
                            <option value="priority">Priority: High to Low</option>
                            <option value="name">Task Name: A to Z</option>
                        </select>

                        <div className="task-search">

                            <Search size={18} />

                            <input
                                type="text"
                                placeholder="Search tasks..."
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                            />

                        </div>

                    </div>

                    {/* Pagination */}
                    {sortedTasks.length > tasksPerPage && (

                        <div className="tasks-pagination">

                            <button
                                type="button"
                                onClick={() => setCurrentPage(prev => prev - 1)}
                                disabled={currentPage === 1}
                            >
                                Previous
                            </button>

                            {Array.from(
                                { length: totalPages },
                                (_, index) => index + 1
                            ).map(page => (

                                <button
                                    type="button"
                                    key={page}
                                    className={currentPage === page ? 'active' : ''}
                                    onClick={() => setCurrentPage(page)}
                                >
                                    {page}
                                </button>
                            ))}

                            <button
                                type="button"
                                onClick={() => setCurrentPage(prev => prev + 1)}
                                disabled={currentPage === totalPages}
                            >
                                Next
                            </button>

                            <span>
                                Page {currentPage} of {totalPages}
                            </span>

                        </div>
                    )}

                </div>

                {/* Tasks Table */}
                <div className="tasks-table">

                    <div className="task-table-header">
                        <span>Task Name</span>
                        <span>Project</span>
                        <span>Assigned To</span>
                        <span>Priority</span>
                        <span>Due Date</span>
                        <span>Deadline</span>
                        <span>Status</span>
                        <span>Actions</span>
                    </div>

                    {sortedTasks.length > 0 ? (

                        paginatedTasks.map(task => {

                            const deadlineStatus = getDeadlineStatus(
                                task.dueDate,
                                task.status
                            )

                            const canUpdateStatus =
                                isAdmin ||
                                task.assignedToIds?.some(id =>
                                    String(id) === String(currentUserId)
                                )

                            return (

                                <div
                                    className="task-table-row"
                                    key={task.id}
                                >

                                    <button
                                        type="button"
                                        className="task-name-button"
                                        onClick={() => handleViewTask(task)}
                                    >
                                        {task.name}
                                    </button>

                                    <span>{task.project}</span>

                                    <span className="assigned-member">
                                        {task.assignedTo || 'Not Assigned'}
                                    </span>

                                    <span className={`priority ${toClassName(task.priority)}`}>
                                        {task.priority}
                                    </span>

                                    <span>{formatDate(task.dueDate)}</span>

                                    <span className={`deadline-status ${toClassName(deadlineStatus)}`}>
                                        {deadlineStatus}
                                    </span>

                                    <select
                                        className={`task-status-select ${toClassName(task.status)}`}
                                        value={task.status}
                                        disabled={!canUpdateStatus}
                                        onChange={e =>
                                            handleStatusChange(task.id, e.target.value)
                                        }
                                    >
                                        <option value="Pending">Not Started</option>
                                        <option value="In Progress">In Progress</option>
                                        <option value="Completed">Finished</option>
                                    </select>

                                    <div className="task-actions">

                                        {isAdmin && (
                                            <>
                                                <button
                                                    type="button"
                                                    className="task-edit-button"
                                                    onClick={() => handleEditTask(task)}
                                                >
                                                    Edit
                                                </button>

                                                <button
                                                    type="button"
                                                    className="task-delete-button"
                                                    onClick={() => requestDeleteTask(task.id)}
                                                >
                                                    Delete
                                                </button>
                                            </>
                                        )}

                                    </div>

                                </div>
                            )
                        })

                    ) : (

                        <EmptyState
                            icon={ListTodo}
                            title={tasks.length === 0 ? 'No tasks yet' : 'No matching tasks'}
                            message={
                                tasks.length === 0
                                    ? 'Create a task and assign it to a team member to get started.'
                                    : 'Try a different search or clear the filters.'
                            }
                            actionLabel={
                                tasks.length === 0
                                    ? (isAdmin ? 'Add New Task' : '')
                                    : 'Clear Filters'
                            }
                            onAction={() => {

                                if (tasks.length === 0 && isAdmin) {

                                    resetForm()
                                    setShowForm(true)

                                } else {

                                    setStatusFilter('All')
                                    setPriorityFilter('All')
                                    setDateFilter('All')
                                    setAssignmentFilter('All')
                                    setSortBy('default')
                                    setSearchTerm('')
                                }
                            }}
                        />
                    )}

                </div>

            </div>

            {/* Delete Confirmation */}
            <ConfirmDialog
                open={pendingDeleteId !== null}
                title="Delete task?"
                message={
                    pendingDeleteId
                        ? `"${tasks.find(task => task.id === pendingDeleteId)?.name || 'This task'}" will be permanently deleted.`
                        : ''
                }
                confirmLabel="Delete"
                danger
                onConfirm={confirmDeleteTask}
                onCancel={() => setPendingDeleteId(null)}
            />

        </div>
    )
}

export default Tasks
