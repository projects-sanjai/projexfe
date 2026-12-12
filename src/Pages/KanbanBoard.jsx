
import React, { useEffect, useState } from 'react'

import {
    Kanban,
    CalendarDays,
    Folder,
    CircleAlert,
    LoaderCircle,
    GripVertical,
    RefreshCw,
    Search,
    Filter,
    X
} from 'lucide-react'

import API from '../config/api'
import { useToast } from '../Components/Toast'

import './KanbanBoard.css'

const STATUSES = [
    'Pending',
    'In Progress',
    'Completed'
]

function KanbanBoard() {
    const toast = useToast()

    const [tasks, setTasks] = useState([])
    const [loading, setLoading] = useState(true)
    const [draggedTask, setDraggedTask] = useState(null)
    const [dragOverStatus, setDragOverStatus] = useState(null)
    const [updating, setUpdating] = useState(false)

    const [searchTerm, setSearchTerm] = useState('')
    const [selectedProject, setSelectedProject] = useState('All')

    // Get task ID
    const getTaskId = (task) => {
        return task._id || task.id
    }

    // Load tasks from backend
    const fetchTasks = async () => {
        try {
            setLoading(true)

            const response = await API.get('/tasks')

            setTasks(
                Array.isArray(response.data)
                    ? response.data
                    : []
            )
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                'Failed to load tasks.'
            )
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchTasks()
    }, [])

    // Get project name
    const getProjectName = (task) => {
        if (!task.project) {
            return 'No Project'
        }

        if (typeof task.project === 'object') {
            return task.project.name || 'No Project'
        }

        return 'Project'
    }

    // Get assigned member names
    const getAssignedNames = (task) => {
        if (
            !task.assignedTo ||
            (Array.isArray(task.assignedTo) && task.assignedTo.length === 0)
        ) {
            return 'Not Assigned'
        }

        const assigned = Array.isArray(task.assignedTo)
            ? task.assignedTo
            : [task.assignedTo]

        return assigned.map(member => {
            if (member && typeof member === 'object') {
                return member.name || 'Team Member'
            }

            return 'Team Member'
        }).join(', ')
    }

    // Format due date
    const getDueDate = (date) => {
        if (!date) return 'No due date'

        const parsedDate = new Date(date)

        if (Number.isNaN(parsedDate.getTime())) {
            return 'Invalid date'
        }

        return parsedDate.toLocaleDateString('en-GB')
    }

    // Get unique project names
    const projectNames = [
        ...new Set(
            tasks.map(task => getProjectName(task))
        )
    ].filter(name => name !== 'No Project' && name !== 'Project')

    // Filter tasks by search and project
    const filteredTasks = tasks.filter(task => {
        const search = searchTerm.trim().toLowerCase()

        const title = String(task.title || task.name || '').toLowerCase()
        const description = String(task.description || '').toLowerCase()
        const projectName = getProjectName(task).toLowerCase()

        const matchesSearch =
            title.includes(search) ||
            description.includes(search) ||
            projectName.includes(search)

        const matchesProject =
            selectedProject === 'All' ||
            projectName === selectedProject.toLowerCase()

        return matchesSearch && matchesProject
    })

    // Count tasks in each column
    const getTaskCount = (status) => {
        return filteredTasks.filter(
            task => task.status === status
        ).length
    }

    // Start dragging a task
    const handleDragStart = (event, task) => {
        setDraggedTask(task)

        event.dataTransfer.effectAllowed = 'move'

        event.dataTransfer.setData(
            'text/plain',
            String(getTaskId(task))
        )
    }

    // Highlight destination column
    const handleDragOver = (event, status) => {
        event.preventDefault()

        event.dataTransfer.dropEffect = 'move'

        setDragOverStatus(status)
    }

    // Remove highlight when leaving column
    const handleDragLeave = (event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
            setDragOverStatus(null)
        }
    }

    // Change task status using drag and drop
    const handleDrop = async (event, newStatus) => {
        event.preventDefault()

        setDragOverStatus(null)

        if (!draggedTask || updating) return

        const taskId = getTaskId(draggedTask)
        const oldStatus = draggedTask.status

        setDraggedTask(null)

        if (oldStatus === newStatus) return

        try {
            setUpdating(true)

            await API.put(`/tasks/${taskId}`, {
                status: newStatus
            })

            setTasks(previousTasks =>
                previousTasks.map(task =>
                    getTaskId(task) === taskId
                        ? { ...task, status: newStatus }
                        : task
                )
            )

            toast.success(
                `Task moved to ${newStatus}.`
            )
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                'Failed to update task status.'
            )
        } finally {
            setUpdating(false)
        }
    }

    // Change status using dropdown
    const handleStatusChange = async (task, newStatus) => {
        const taskId = getTaskId(task)

        if (task.status === newStatus || updating) return

        try {
            setUpdating(true)

            await API.put(`/tasks/${taskId}`, {
                status: newStatus
            })

            setTasks(previousTasks =>
                previousTasks.map(item =>
                    getTaskId(item) === taskId
                        ? { ...item, status: newStatus }
                        : item
                )
            )

            toast.success('Task status updated.')
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                'Failed to update task status.'
            )
        } finally {
            setUpdating(false)
        }
    }

    // Clear search and project filter
    const clearFilters = () => {
        setSearchTerm('')
        setSelectedProject('All')
    }

    const hasActiveFilters =
        searchTerm.trim() !== '' ||
        selectedProject !== 'All'

    return (
        <div className="kanban-page">

            {/* Premium Clean Page Heading */}
            <div className="kanban-header">

                <div className="kanban-heading-main">

                    <div className="kanban-heading-icon">
                        <Kanban size={25} strokeWidth={2} />
                    </div>

                    <div className="kanban-heading-content">
                        <span className="kanban-eyebrow">
                            WORKSPACE
                        </span>

                        <h2>Kanban Board</h2>

                        <p>
                            Organize and track your tasks by status
                        </p>
                    </div>

                </div>

                <button
                    type="button"
                    className="kanban-refresh-btn"
                    onClick={fetchTasks}
                    disabled={loading || updating}
                >
                    <RefreshCw
                        size={16}
                        className={loading ? 'kanban-spinning' : ''}
                    />
                    Refresh
                </button>

            </div>

            {/* Search and Project Filters */}
            <div className="kanban-filters">

                <div className="kanban-search">
                    <Search size={18} />

                    <input
                        type="text"
                        placeholder="Search tasks, descriptions or projects..."
                        value={searchTerm}
                        onChange={event =>
                            setSearchTerm(event.target.value)
                        }
                    />

                    {searchTerm && (
                        <button
                            type="button"
                            className="kanban-clear-search"
                            onClick={() => setSearchTerm('')}
                            aria-label="Clear search"
                        >
                            <X size={16} />
                        </button>
                    )}
                </div>

                <div className="kanban-project-filter">
                    <Filter size={18} />

                    <select
                        value={selectedProject}
                        onChange={event =>
                            setSelectedProject(event.target.value)
                        }
                    >
                        <option value="All">All Projects</option>

                        {projectNames.map(project => (
                            <option key={project} value={project}>
                                {project}
                            </option>
                        ))}
                    </select>
                </div>

                {hasActiveFilters && (
                    <button
                        type="button"
                        className="kanban-reset-filter"
                        onClick={clearFilters}
                    >
                        <X size={15} />
                        Clear Filters
                    </button>
                )}

            </div>

            {/* Results Information */}
            {!loading && (
                <div className="kanban-results-info">
                    Showing {filteredTasks.length} of {tasks.length} tasks
                </div>
            )}

            {/* Board */}
            {loading ? (

                <div className="kanban-loading">
                    <LoaderCircle size={28} />
                    <p>Loading tasks...</p>
                </div>

            ) : (

                <div className="kanban-columns">

                    {STATUSES.map(status => (

                        <div
                            className={`kanban-column ${status.toLowerCase().replace(' ', '-')} ${
                                dragOverStatus === status ? 'drag-over' : ''
                            }`}
                            key={status}
                            onDragOver={event =>
                                handleDragOver(event, status)
                            }
                            onDragLeave={handleDragLeave}
                            onDrop={event =>
                                handleDrop(event, status)
                            }
                        >

                            {/* Column Header */}
                            <div className="kanban-column-header">

                                <h3>{status}</h3>

                                <span>
                                    {getTaskCount(status)}
                                </span>

                            </div>

                            {/* Task Cards */}
                            <div className="kanban-card-list">

                                {filteredTasks
                                    .filter(task => task.status === status)
                                    .map(task => (

                                        <div
                                            className={`kanban-task-card ${
                                                draggedTask &&
                                                getTaskId(draggedTask) === getTaskId(task)
                                                    ? 'dragging'
                                                    : ''
                                            }`}
                                            key={getTaskId(task)}
                                            draggable={!updating}
                                            onDragStart={event =>
                                                handleDragStart(event, task)
                                            }
                                            onDragEnd={() => {
                                                setDraggedTask(null)
                                                setDragOverStatus(null)
                                            }}
                                        >

                                            {/* Card Top */}
                                            <div className="kanban-card-top">

                                                <span
                                                    className={`kanban-priority ${String(task.priority || 'Medium').toLowerCase()}`}
                                                >
                                                    {task.priority || 'Medium'}
                                                </span>

                                                <GripVertical
                                                    size={17}
                                                    className="kanban-drag-icon"
                                                />

                                            </div>

                                            {/* Task Title */}
                                            <h4>
                                                {task.title || task.name}
                                            </h4>

                                            {/* Description */}
                                            {task.description && (
                                                <p className="kanban-description">
                                                    {task.description}
                                                </p>
                                            )}

                                            {/* Project and Due Date */}
                                            <div className="kanban-card-info">

                                                <span>
                                                    <Folder size={14} />
                                                    {getProjectName(task)}
                                                </span>

                                                <span>
                                                    <CalendarDays size={14} />
                                                    {getDueDate(task.dueDate)}
                                                </span>

                                            </div>

                                            {/* Assigned Members */}
                                            <div className="kanban-assigned">
                                                Assigned: {getAssignedNames(task)}
                                            </div>

                                            {/* Status Dropdown */}
                                            <div className="kanban-status-control">

                                                <label>
                                                    Change Status
                                                </label>

                                                <select
                                                    value={task.status}
                                                    disabled={updating}
                                                    onChange={event =>
                                                        handleStatusChange(
                                                            task,
                                                            event.target.value
                                                        )
                                                    }
                                                >

                                                    {STATUSES.map(item => (
                                                        <option
                                                            key={item}
                                                            value={item}
                                                        >
                                                            {item}
                                                        </option>
                                                    ))}

                                                </select>

                                            </div>

                                        </div>

                                    ))}

                                {/* Empty Column */}
                                {getTaskCount(status) === 0 && (

                                    <div className="kanban-empty">
                                        <CircleAlert size={20} />

                                        <p>
                                            {hasActiveFilters
                                                ? 'No matching tasks'
                                                : 'No tasks here'
                                            }
                                        </p>
                                    </div>

                                )}

                            </div>

                        </div>

                    ))}

                </div>

            )}

        </div>
    )
}

export default KanbanBoard
