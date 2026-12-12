
import React, { useEffect, useState } from 'react'

import {
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
    CalendarDays,
    X
} from 'lucide-react'

import { useNavigate } from 'react-router-dom'

import API from '../config/api'
import './Calendar.css'

function Calendar() {
    const navigate = useNavigate()

    const [currentDate, setCurrentDate] = useState(new Date())
    const [tasks, setTasks] = useState([])
    const [projects, setProjects] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [selectedTask, setSelectedTask] = useState(null)

    // Extract arrays from API responses
    const extractItems = (data, key) => {
        if (Array.isArray(data)) return data
        if (Array.isArray(data?.[key])) return data[key]
        if (Array.isArray(data?.data)) return data.data
        if (Array.isArray(data?.data?.[key])) return data.data[key]

        return []
    }

    // Fetch tasks and projects
    useEffect(() => {
        const fetchCalendarData = async () => {
            try {
                setLoading(true)
                setError('')

                const [taskRes, projectRes] = await Promise.all([
                    API.get('/tasks'),
                    API.get('/projects')
                ])

                setTasks(extractItems(taskRes.data, 'tasks'))
                setProjects(extractItems(projectRes.data, 'projects'))

            } catch (error) {
                console.error('Calendar loading error:', error)
                setError('Unable to load calendar data. Please try again.')
            } finally {
                setLoading(false)
            }
        }

        fetchCalendarData()
    }, [])

    const year = currentDate.getFullYear()
    const month = currentDate.getMonth()

    // Calculate the first weekday and total days for the displayed month
    const firstDay = new Date(year, month, 1).getDay()
    const daysInMonth = new Date(year, month + 1, 0).getDate()

    // Change displayed month
    const changeMonth = (amount) => {
        setCurrentDate(new Date(year, month + amount, 1))
    }

    // Change displayed year while keeping the current month
    const changeYear = (amount) => {
        setCurrentDate(new Date(year + amount, month, 1))
    }

    // Go back to the current month and year
    const goToToday = () => {
        setCurrentDate(new Date())
    }

    // Get date without timezone shifting
    const getDateKey = (date) => {
        if (!date) return ''

        if (typeof date === 'string') {
            const match = date.match(/^(\d{4}-\d{2}-\d{2})/)

            if (match) return match[1]
        }

        const parsedDate = new Date(date)

        if (Number.isNaN(parsedDate.getTime())) {
            return ''
        }

        return [
            parsedDate.getFullYear(),
            String(parsedDate.getMonth() + 1).padStart(2, '0'),
            String(parsedDate.getDate()).padStart(2, '0')
        ].join('-')
    }

    // Format date for display
    const formatDisplayDate = (date) => {
        const dateKey = getDateKey(date)

        if (!dateKey) return 'Not available'

        const [dateYear, dateMonth, dateDay] = dateKey
            .split('-')
            .map(Number)

        return new Date(
            dateYear,
            dateMonth - 1,
            dateDay
        ).toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        })
    }

    // Get project name from task
    const getProjectName = (project) => {
        if (!project) return 'No project'

        if (typeof project === 'string') {
            return project
        }

        return project.name || 'No project'
    }

    // Get assigned member names
    const getAssignedNames = (assignedTo) => {
        if (!assignedTo) return 'Not assigned'

        if (typeof assignedTo === 'string') {
            return assignedTo
        }

        if (Array.isArray(assignedTo)) {
            return assignedTo
                .map(member =>
                    typeof member === 'string'
                        ? member
                        : member?.name || member?.email || ''
                )
                .filter(Boolean)
                .join(', ') || 'Not assigned'
        }

        return assignedTo.name ||
            assignedTo.email ||
            'Not assigned'
    }

    // Get tasks and projects for a particular day
    const getItemsForDate = (day) => {
        const date = new Date(year, month, day)

        const dateKey = [
            date.getFullYear(),
            String(date.getMonth() + 1).padStart(2, '0'),
            String(date.getDate()).padStart(2, '0')
        ].join('-')

        // Tasks for selected date
        const taskItems = tasks
            .filter(task => getDateKey(task.dueDate) === dateKey)
            .map((task, index) => ({
                id: task._id || task.id || `task-${index}`,
                name: task.title || task.name || 'Untitled Task',
                description: task.description || '',
                status: task.status || 'Pending',
                priority: task.priority || 'Medium',
                dueDate: task.dueDate,
                project: getProjectName(task.project),
                assignedTo: task.assignedTo || task.assignedUsers,
                type: 'task'
            }))

        // Projects for selected date
        const projectItems = projects
            .filter(project => getDateKey(project.dueDate) === dateKey)
            .map(project => ({
                id: project._id || project.id || project.projectId || '',
                name: project.name || 'Untitled Project',
                description: project.description || '',
                status: project.status || 'Pending',
                dueDate: project.dueDate,
                type: 'project'
            }))

        return [...taskItems, ...projectItems]
    }

    // Convert status into CSS class
    const getStatusClass = (status) => {
        return String(status || 'pending')
            .toLowerCase()
            .replace(/\s+/g, '-')
    }

    // Open calendar item
    const openItem = (item) => {
        if (item.type === 'task') {
            setSelectedTask(item)
            return
        }

        if (item.type === 'project') {
            if (!item.id) {
                console.error('Project ID is missing:', item)
                return
            }

            navigate(`/projects/${item.id}`)
        }
    }

    const today = new Date()

    return (
        <div className="calendar-page">

            {/* Calendar Header */}
            <div className="calendar-header">

                <div className="calendar-heading-main">

                    <div className="calendar-heading-icon">
                        <CalendarDays size={25} strokeWidth={2} />
                    </div>

                    <div className="calendar-heading-content">
                        <span className="calendar-eyebrow">
                            PLANNING
                        </span>

                        <h1>Calendar</h1>

                        <p>
                            Track your project and task deadlines
                        </p>
                    </div>

                </div>

                {/* Month and Year Controls */}
                <div className="calendar-month-controls">

                    <button
                        type="button"
                        className="calendar-year-button"
                        onClick={() => changeYear(-1)}
                        aria-label="Previous year"
                        title="Previous year"
                    >
                        <ChevronsLeft size={19} />
                    </button>

                    <button
                        type="button"
                        onClick={() => changeMonth(-1)}
                        aria-label="Previous month"
                        title="Previous month"
                    >
                        <ChevronLeft size={20} />
                    </button>

                    <h2>
                        {currentDate.toLocaleDateString('en-US', {
                            month: 'long',
                            year: 'numeric'
                        })}
                    </h2>

                    <button
                        type="button"
                        onClick={() => changeMonth(1)}
                        aria-label="Next month"
                        title="Next month"
                    >
                        <ChevronRight size={20} />
                    </button>

                    <button
                        type="button"
                        className="calendar-year-button"
                        onClick={() => changeYear(1)}
                        aria-label="Next year"
                        title="Next year"
                    >
                        <ChevronsRight size={19} />
                    </button>

                    <button
                        type="button"
                        className="calendar-today-button"
                        onClick={goToToday}
                    >
                        Today
                    </button>

                </div>

            </div>

            {/* Calendar Legend */}
            <div className="calendar-legend">

                <span>
                    <i className="pending-dot"></i>
                    Pending
                </span>

                <span>
                    <i className="progress-dot"></i>
                    In Progress
                </span>

                <span>
                    <i className="completed-dot"></i>
                    Completed
                </span>

                <span>
                    <i className="project-dot"></i>
                    Project
                </span>

            </div>

            {/* Calendar Content */}
            {loading ? (

                <div className="calendar-loading">
                    Loading calendar...
                </div>

            ) : error ? (

                <div className="calendar-error">
                    {error}
                </div>

            ) : (

                <div className="calendar-grid">

                    {/* Weekday Headings */}
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                        <div
                            className="calendar-weekday"
                            key={day}
                        >
                            {day}
                        </div>
                    ))}

                    {/* Empty Days Before First Date */}
                    {Array.from({ length: firstDay }).map((_, index) => (
                        <div
                            className="calendar-day empty"
                            key={`empty-${index}`}
                        />
                    ))}

                    {/* Month Dates */}
                    {Array.from({ length: daysInMonth }).map((_, index) => {

                        const day = index + 1
                        const items = getItemsForDate(day)

                        const isToday =
                            today.getDate() === day &&
                            today.getMonth() === month &&
                            today.getFullYear() === year

                        return (
                            <div
                                className={`calendar-day ${isToday ? 'today' : ''}`}
                                key={day}
                            >

                                <span className="calendar-day-number">
                                    {day}
                                </span>

                                <div className="calendar-day-items">

                                    {items.map((item, itemIndex) => (

                                        <button
                                            type="button"
                                            key={`${item.type}-${item.id || itemIndex}`}
                                            className={`calendar-event ${
                                                item.type === 'project'
                                                    ? 'project-event'
                                                    : getStatusClass(item.status)
                                            }`}
                                            onClick={() => openItem(item)}
                                            title={`${item.type}: ${item.name}`}
                                        >
                                            {item.type === 'project' && '📁 '}
                                            {item.name}
                                        </button>

                                    ))}

                                </div>

                            </div>
                        )
                    })}

                </div>

            )}

            {/* Calendar Summary */}
            {!loading && !error && (
                <div className="calendar-summary">
                    <CalendarDays size={18} />

                    {tasks.length} tasks and {projects.length} projects loaded
                </div>
            )}

            {/* Task Details Popup */}
            {selectedTask && (

                <div
                    className="calendar-task-overlay"
                    onClick={() => setSelectedTask(null)}
                >

                    <div
                        className="calendar-task-modal"
                        onClick={e => e.stopPropagation()}
                    >

                        <div className="calendar-task-modal-heading">

                            <div>
                                <h2>Task Details</h2>
                                <p>View task information</p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setSelectedTask(null)}
                                aria-label="Close task details"
                            >
                                <X size={20} />
                            </button>

                        </div>

                        <div className="calendar-task-details">

                            <h3>{selectedTask.name}</h3>

                            <div className="calendar-task-detail-item">
                                <span>Project</span>
                                <strong>{selectedTask.project}</strong>
                            </div>

                            <div className="calendar-task-detail-item">
                                <span>Status</span>
                                <strong className={`calendar-detail-status ${getStatusClass(selectedTask.status)}`}>
                                    {selectedTask.status}
                                </strong>
                            </div>

                            <div className="calendar-task-detail-item">
                                <span>Priority</span>
                                <strong>{selectedTask.priority}</strong>
                            </div>

                            <div className="calendar-task-detail-item">
                                <span>Assigned To</span>
                                <strong>
                                    {getAssignedNames(selectedTask.assignedTo)}
                                </strong>
                            </div>

                            <div className="calendar-task-detail-item">
                                <span>Due Date</span>
                                <strong>
                                    {formatDisplayDate(selectedTask.dueDate)}
                                </strong>
                            </div>

                            <div className="calendar-task-detail-item">
                                <span>Description</span>
                                <p>
                                    {selectedTask.description || 'No description available.'}
                                </p>
                            </div>

                        </div>

                        <div className="calendar-task-modal-footer">

                            <button
                                type="button"
                                onClick={() => {
                                    setSelectedTask(null)
                                    navigate('/tasks')
                                }}
                            >
                                Go to Tasks
                            </button>

                        </div>

                    </div>

                </div>

            )}

        </div>
    )
}

export default Calendar
