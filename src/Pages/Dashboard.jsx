
import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import {
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    Tooltip,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid
} from 'recharts'

import {
    Activity,
    Plus,
    MessageCircle,
    RefreshCw,
    Clock,
    FolderKanban,
    Rocket,
    ListTodo,
    BadgeCheck,
    CalendarClock,
    TriangleAlert,
    CalendarDays
} from 'lucide-react'

import API from '../config/api'
import './Dashboard.css'

import {
    formatDate,
    getDeadlineStatus,
    toClassName
} from '../utils/format'

// =================================
// CUSTOM CHART TOOLTIP
// =================================

function CustomChartTooltip({ active, payload, total, chartType }) {
    if (!active || !payload || !payload.length) {
        return null
    }

    const item = payload[0].payload

    const percentage = total > 0
        ? Math.round((item.value / total) * 100)
        : 0

    let description = ''

    if (chartType === 'tasks') {
        if (item.name === 'Finished') {
            description = 'These tasks have been successfully completed.'
        } else if (item.name === 'In Progress') {
            description = 'These tasks are currently being worked on.'
        } else {
            description = 'These tasks are waiting to be started.'
        }
    } else {
        if (item.name === 'Completed') {
            description = 'Projects that have been completed.'
        } else if (item.name === 'In Progress') {
            description = 'Projects currently under development.'
        } else {
            description = 'Projects that are waiting to begin.'
        }
    }

    return (
        <div className="custom-chart-tooltip">
            <strong>{item.name}</strong>

            <p className="tooltip-count">
                {item.value} {chartType === 'tasks' ? 'Tasks' : 'Projects'}
            </p>

            <p className="tooltip-percentage">
                {percentage}% of total
            </p>

            <p className="tooltip-description">
                {description}
            </p>
        </div>
    )
}

// =================================
// ACTIVITY ICON
// =================================

function ActivityIcon({ action }) {
    const iconProps = {
        size: 18,
        strokeWidth: 2.2
    }

    if (action === 'created') {
        return <Plus {...iconProps} />
    }

    if (action === 'commented') {
        return <MessageCircle {...iconProps} />
    }

    if (action === 'status_changed') {
        return <RefreshCw {...iconProps} />
    }

    return <Activity {...iconProps} />
}

// =================================
// FORMAT ACTIVITY DATE
// =================================

function formatActivityDate(date) {
    if (!date) return ''

    const activityDate = new Date(date)

    if (Number.isNaN(activityDate.getTime())) {
        return ''
    }

    return activityDate.toLocaleString([], {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    })
}

// =================================
// DASHBOARD
// =================================

function Dashboard() {
    const navigate = useNavigate()

    const [dashboardProjects, setDashboardProjects] = useState([])
    const [dashboardTasks, setDashboardTasks] = useState([])
    const [recentActivities, setRecentActivities] = useState([])

    const [dashboardLoading, setDashboardLoading] = useState(true)
    const [activityLoading, setActivityLoading] = useState(true)
    const [dashboardError, setDashboardError] = useState('')

    const [activeProjectStatus, setActiveProjectStatus] = useState(null)
    const [activeTaskStatus, setActiveTaskStatus] = useState(null)
    const [selectedDeadlineFilter, setSelectedDeadlineFilter] = useState(null)
    const [activeStatTarget, setActiveStatTarget] = useState(null)

    // =================================
    // FETCH DASHBOARD DATA
    // =================================

    useEffect(() => {
        const fetchDashboardData = async () => {
            try {
                setDashboardLoading(true)
                setDashboardError('')

                const [projectResponse, taskResponse] =
                    await Promise.all([
                        API.get('/projects'),
                        API.get('/tasks')
                    ])

                const projectData = projectResponse.data
                const taskData = taskResponse.data

                const projectList = Array.isArray(projectData)
                    ? projectData
                    : projectData.projects || []

                const taskList = Array.isArray(taskData)
                    ? taskData
                    : taskData.tasks || []

                const formattedProjects = projectList.map(project => ({
                    ...project,
                    id: project._id || project.id,
                    name: project.name,
                    description: project.description || '',
                    status: project.status,
                    progress: project.progress || 0,
                    dueDate: project.dueDate
                }))

                const formattedTasks = taskList.map(task => ({
                    ...task,
                    id: task._id || task.id,
                    name: task.title || task.name,
                    project: task.project?.name ||
                        task.projectName ||
                        task.project ||
                        'Project',
                    assignedTo: Array.isArray(task.assignedTo)
                        ? task.assignedTo.map(user =>
                            typeof user === 'object' ? user.name : user
                        ).join(', ') || 'Not Assigned'
                        : task.assignedTo?.name ||
                            task.assignedTo ||
                            'Not Assigned',
                    dueDate: task.dueDate,
                    status: task.status
                }))

                setDashboardProjects(formattedProjects)
                setDashboardTasks(formattedTasks)

            } catch (error) {
                console.error('Dashboard loading error:', error)

                setDashboardError(
                    error.response?.data?.message ||
                    'Unable to load dashboard data.'
                )
            } finally {
                setDashboardLoading(false)
            }
        }

        fetchDashboardData()
    }, [])

    // =================================
    // FETCH RECENT ACTIVITY
    // =================================

    useEffect(() => {
        const fetchRecentActivity = async () => {
            try {
                setActivityLoading(true)

                const response = await API.get('/dashboard/activity')

                setRecentActivities(
                    response.data.activities || []
                )

            } catch (error) {
                console.error('Recent activity loading error:', error)
                setRecentActivities([])
            } finally {
                setActivityLoading(false)
            }
        }

        fetchRecentActivity()
    }, [])

    const projects = dashboardProjects
    const tasks = dashboardTasks

    // =================================
    // DASHBOARD STATISTICS
    // =================================

    const totalProjects = projects.length

    const activeProjects = projects.filter(
        project => project.status === 'In Progress'
    ).length

    const totalTasks = tasks.length

    const completedTasks = tasks.filter(
        task => task.status === 'Completed'
    ).length

    const overdueTasks = tasks.filter(task => {
        if (!task.dueDate || task.status === 'Completed') {
            return false
        }

        return getDeadlineStatus(task.dueDate, task.status) === 'Overdue'
    }).length

    // =================================
    // UPCOMING DEADLINES
    // =================================

    const taskDeadlines = tasks
        .filter(task =>
            task.status !== 'Completed' &&
            task.dueDate &&
            !Number.isNaN(new Date(task.dueDate).getTime())
        )
        .map(task => ({
            ...task,
            itemType: 'Task',
            deadlineName: task.name,
            deadlineStatus: getDeadlineStatus(
                task.dueDate,
                task.status
            )
        }))

    const projectDeadlines = projects
        .filter(project =>
            project.status !== 'Completed' &&
            project.dueDate &&
            !Number.isNaN(new Date(project.dueDate).getTime())
        )
        .map(project => ({
            ...project,
            itemType: 'Project',
            deadlineName: project.name,
            deadlineStatus: getDeadlineStatus(
                project.dueDate,
                project.status
            )
        }))

    const upcomingDeadlines = [
        ...taskDeadlines,
        ...projectDeadlines
    ].sort((a, b) =>
        new Date(a.dueDate) - new Date(b.dueDate)
    )

    const upcomingDeadlineCount = upcomingDeadlines.filter(
        item => item.deadlineStatus !== 'Overdue'
    ).length

    // =================================
    // TASK COMPLETION
    // =================================

    const completionPercentage = totalTasks > 0
        ? Math.round((completedTasks / totalTasks) * 100)
        : 0

    // =================================
    // SCROLL TO SECTION
    // =================================

    const scrollToSection = (sectionId) => {
        const section = document.getElementById(sectionId)

        if (section) {
            section.scrollIntoView({
                behavior: 'smooth',
                block: 'center'
            })
        }
    }

    // =================================
    // HANDLE STAT CARD CLICK
    // =================================

    const handleStatClick = (item) => {
        setActiveStatTarget(item.target)

        if (item.target === 'all-projects') {
            setActiveProjectStatus('all')
            setActiveTaskStatus(null)
            setSelectedDeadlineFilter(null)

        } else if (item.target === 'active-projects') {
            setActiveProjectStatus('In Progress')
            setActiveTaskStatus(null)
            setSelectedDeadlineFilter(null)

        } else if (item.target === 'all-tasks') {
            setActiveTaskStatus('all')
            setActiveProjectStatus(null)
            setSelectedDeadlineFilter(null)

        } else if (item.target === 'completed-tasks') {
            setActiveTaskStatus('Finished')
            setActiveProjectStatus(null)
            setSelectedDeadlineFilter(null)

        } else if (item.target === 'upcoming-deadlines') {
            setSelectedDeadlineFilter('upcoming')
            setActiveProjectStatus(null)
            setActiveTaskStatus(null)

        } else if (item.target === 'overdue-tasks') {
            setSelectedDeadlineFilter('overdue')
            setActiveProjectStatus(null)
            setActiveTaskStatus(null)
        }

        scrollToSection(item.section)
    }

    // =================================
    // STATISTICS CARDS
    // =================================

    const stats = [
        {
            title: 'Total Projects',
            value: totalProjects,
            description: 'All projects in your workspace',
            icon: <FolderKanban size={21} strokeWidth={2} />,
            iconClass: 'stat-icon-projects',
            target: 'all-projects',
            section: 'project-overview'
        },
        {
            title: 'Active Projects',
            value: activeProjects,
            description: 'Projects currently in progress',
            icon: <Rocket size={21} strokeWidth={2} />,
            iconClass: 'stat-icon-active',
            target: 'active-projects',
            section: 'project-overview'
        },
        {
            title: 'Total Tasks',
            value: totalTasks,
            description: 'Tasks across all projects',
            icon: <ListTodo size={21} strokeWidth={2} />,
            iconClass: 'stat-icon-tasks',
            target: 'all-tasks',
            section: 'task-completion'
        },
        {
            title: 'Completed Tasks',
            value: completedTasks,
            description: 'Tasks successfully finished',
            icon: <BadgeCheck size={21} strokeWidth={2} />,
            iconClass: 'stat-icon-completed',
            target: 'completed-tasks',
            section: 'task-completion'
        },
        {
            title: 'Upcoming Deadlines',
            value: upcomingDeadlineCount,
            description: 'Pending tasks and projects due today or later',
            icon: <CalendarClock size={21} strokeWidth={2} />,
            iconClass: 'stat-icon-deadlines',
            target: 'upcoming-deadlines',
            section: 'upcoming-deadlines'
        },
        {
            title: 'Overdue Tasks',
            value: overdueTasks,
            description: 'Tasks that have passed their deadline',
            icon: <TriangleAlert size={21} strokeWidth={2} />,
            iconClass: 'stat-icon-overdue',
            target: 'overdue-tasks',
            section: 'upcoming-deadlines'
        }
    ]

    // =================================
    // PROJECT CHART DATA
    // =================================

    const projectData = [
        {
            name: 'Completed',
            value: projects.filter(
                project => project.status === 'Completed'
            ).length
        },
        {
            name: 'In Progress',
            value: activeProjects
        },
        {
            name: 'Pending',
            value: projects.filter(
                project => project.status === 'Pending'
            ).length
        }
    ]

    const projectColors = [
        '#EA580C',
        '#FDBA74',
        '#E7E5E4'
    ]

    // =================================
    // TASK CHART DATA
    // =================================

    const taskStatusData = [
        {
            name: 'Not Started',
            value: tasks.filter(
                task => task.status === 'Pending'
            ).length
        },
        {
            name: 'In Progress',
            value: tasks.filter(
                task => task.status === 'In Progress'
            ).length
        },
        {
            name: 'Finished',
            value: completedTasks
        }
    ]

    const taskColors = [
        '#FDBA74',
        '#EA580C',
        '#16A34A'
    ]

    // =================================
    // RECENT PROJECTS
    // =================================

    const recentProjects = projects.slice(-3).reverse()

    // =================================
    // RENDER
    // =================================

    return (
        <div className="dashboard">

            {dashboardLoading && (
                <p>Loading dashboard data...</p>
            )}

            {dashboardError && (
                <p className="login-error">
                    {dashboardError}
                </p>
            )}

            {/* PREMIUM DASHBOARD HEADING */}

            <div className="welcome-section">
                <div className="dashboard-heading-icon">
                    <Activity size={25} strokeWidth={2} />
                </div>

                <div className="dashboard-heading-content">
                    <span className="dashboard-eyebrow">
                        WORKSPACE
                    </span>

                    <h1>Dashboard</h1>

                    <p>
                        Here's what's happening with your projects today.
                    </p>
                </div>
            </div>

            {/* STATISTICS CARDS */}

            <div className="stats-grid">
                {stats.map(item => (
                    <button
                        type="button"
                        className={`stat-card ${
                            activeStatTarget === item.target
                                ? 'stat-card-active'
                                : ''
                        }`}
                        key={item.target}
                        onClick={() => handleStatClick(item)}
                    >
                        <div className="stat-top">
                            <span>{item.title}</span>

                            <span className={`stat-icon ${item.iconClass}`}>
                                {item.icon}
                            </span>
                        </div>

                        <h2>{item.value}</h2>
                        <p>{item.description}</p>
                    </button>
                ))}
            </div>

            {/* CHARTS */}

            <div className="charts-grid">

                {/* PROJECT OVERVIEW */}

                <div className="chart-card" id="project-overview">

                    <div className="project-overview-heading">
                        <div>
                            <h3>Project Overview</h3>
                            <p className="chart-subtitle">
                                Project status distribution
                            </p>
                        </div>

                        <span className="project-total-count">
                            {totalProjects} {totalProjects === 1 ? 'Project' : 'Projects'}
                        </span>
                    </div>

                    <div className="pie-container">
                        <ResponsiveContainer width="100%" height={250}>
                            <PieChart>
                                <Pie
                                    data={projectData}
                                    dataKey="value"
                                    nameKey="name"
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={65}
                                    outerRadius={95}
                                    paddingAngle={5}
                                >
                                    {projectData.map((entry, index) => {
                                        const isSelected =
                                            activeProjectStatus === 'all' ||
                                            activeProjectStatus === entry.name

                                        const isDimmed =
                                            activeProjectStatus !== null &&
                                            !isSelected

                                        return (
                                            <Cell
                                                key={entry.name}
                                                fill={projectColors[index]}
                                                opacity={isDimmed ? 0.25 : 1}
                                                stroke={isSelected ? '#C2410C' : 'none'}
                                                strokeWidth={isSelected ? 3 : 0}
                                            />
                                        )
                                    })}
                                </Pie>

                                <Tooltip
                                    content={
                                        <CustomChartTooltip
                                            total={totalProjects}
                                            chartType="projects"
                                        />
                                    }
                                />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>

                    <div className="chart-legend">
                        {projectData.map((item, index) => (
                            <div key={item.name}>
                                <span
                                    className="legend-dot"
                                    style={{
                                        background: projectColors[index]
                                    }}
                                />
                                {item.name}: {item.value}
                            </div>
                        ))}
                    </div>
                </div>

                {/* TASK STATUS OVERVIEW */}

                <div className="chart-card" id="task-completion">

                    <div className="project-overview-heading">
                        <div>
                            <h3>Task Status Overview</h3>
                            <p className="chart-subtitle">
                                Current task status distribution
                            </p>
                        </div>

                        <span className="project-total-count">
                            {totalTasks} {totalTasks === 1 ? 'Task' : 'Tasks'}
                        </span>
                    </div>

                    <div className="dashboard-completion">
                        <div className="completion-info">
                            <span>Overall Task Completion</span>
                            <strong>{completionPercentage}%</strong>
                        </div>

                        <div className="completion-track">
                            <div
                                className="completion-fill"
                                style={{
                                    width: `${completionPercentage}%`
                                }}
                            />
                        </div>
                    </div>

                    <ResponsiveContainer width="100%" height={250}>
                        <BarChart
                            data={taskStatusData}
                            margin={{
                                top: 15,
                                right: 15,
                                left: 0,
                                bottom: 5
                            }}
                        >
                            <CartesianGrid
                                strokeDasharray="3 3"
                                vertical={false}
                            />

                            <XAxis dataKey="name" />
                            <YAxis allowDecimals={false} />

                            <Tooltip
                                content={
                                    <CustomChartTooltip
                                        total={totalTasks}
                                        chartType="tasks"
                                    />
                                }
                            />

                            <Bar
                                dataKey="value"
                                name="Tasks"
                                radius={[6, 6, 0, 0]}
                                barSize={45}
                            >
                                {taskStatusData.map((entry, index) => {
                                    const isSelected =
                                        activeTaskStatus === 'all' ||
                                        activeTaskStatus === entry.name

                                    const isDimmed =
                                        activeTaskStatus !== null &&
                                        !isSelected

                                    return (
                                        <Cell
                                            key={entry.name}
                                            fill={taskColors[index]}
                                            opacity={isDimmed ? 0.25 : 1}
                                            stroke={isSelected ? '#C2410C' : 'none'}
                                            strokeWidth={isSelected ? 3 : 0}
                                        />
                                    )
                                })}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* UPCOMING DEADLINES */}

            <div
                className="upcoming-deadlines"
                id="upcoming-deadlines"
            >
                <div className="section-heading">
                    <div>
                        <h3>Upcoming Deadlines</h3>
                        <p>
                            Keep track of your pending tasks and deadlines
                        </p>
                    </div>

                    <button
                        type="button"
                        className="view-all-btn"
                        onClick={() => navigate('/tasks')}
                    >
                        View All Tasks
                    </button>
                </div>

                <div className="upcoming-tasks-list">
                    {upcomingDeadlines.length > 0 ? (
                        upcomingDeadlines.map(item => {
                            const isHighlighted =
                                selectedDeadlineFilter === 'overdue'
                                    ? item.deadlineStatus === 'Overdue'
                                    : selectedDeadlineFilter === 'upcoming'
                                        ? item.deadlineStatus !== 'Overdue'
                                        : false

                            const isDimmed =
                                selectedDeadlineFilter !== null &&
                                !isHighlighted

                            return (
                                <div
                                    className={`upcoming-task-row ${
                                        isHighlighted ? 'deadline-row-active' : ''
                                    }`}
                                    key={`${item.itemType}-${item.id}`}
                                    style={{
                                        opacity: isDimmed ? 0.4 : 1
                                    }}
                                >
                                    <div className={`upcoming-item-icon ${
                                        item.itemType === 'Project'
                                            ? 'upcoming-project-icon'
                                            : 'upcoming-task-icon'
                                    }`}>
                                        {item.itemType === 'Project'
                                            ? <CalendarDays size={20} strokeWidth={2} />
                                            : <ListTodo size={20} strokeWidth={2} />
                                        }
                                    </div>

                                    <div className="upcoming-task-details">
                                        <strong>{item.deadlineName}</strong>

                                        <p>
                                            {item.itemType === 'Project'
                                                ? 'Project Deadline'
                                                : item.project}
                                        </p>

                                        {item.itemType === 'Task' && (
                                            <small>
                                                Assigned to: {item.assignedTo || 'Not Assigned'}
                                            </small>
                                        )}
                                    </div>

                                    <div className="upcoming-task-date">
                                        <span>Due Date</span>
                                        <strong>{formatDate(item.dueDate)}</strong>
                                    </div>

                                    <span
                                        className={`upcoming-deadline-status ${toClassName(item.deadlineStatus)}`}
                                    >
                                        {item.deadlineStatus}
                                    </span>
                                </div>
                            )
                        })
                    ) : (
                        <p className="no-upcoming-tasks">
                            No pending tasks or projects with upcoming deadlines. All caught up!
                        </p>
                    )}
                </div>
            </div>

            {/* RECENT ACTIVITY */}

            <div className="recent-activity" id="recent-activity">

                <div className="section-heading">
                    <div>
                        <h3>Recent Activity</h3>
                        <p>Stay updated with the latest team activities</p>
                    </div>

                    <span className="activity-count">
                        {recentActivities.length} Activities
                    </span>
                </div>

                {activityLoading ? (
                    <p className="activity-message">
                        Loading recent activities...
                    </p>
                ) : recentActivities.length > 0 ? (
                    <div className="activity-list">

                        {recentActivities.map((activity, index) => (
                            <div
                                className="activity-item"
                                key={activity.id || `${activity.taskId}-${index}`}
                            >
                                <div className={`activity-icon activity-${activity.action}`}>
                                    <ActivityIcon action={activity.action} />
                                </div>

                                <div className="activity-content">

                                    <div className="activity-main">
                                        <strong>
                                            {activity.actorName || 'User'}
                                        </strong>

                                        <span>
                                            {activity.description}
                                        </span>
                                    </div>

                                    <button
                                        type="button"
                                        className="activity-task-link"
                                        onClick={() => navigate('/tasks')}
                                    >
                                        {activity.taskTitle}
                                    </button>

                                    <p className="activity-project">
                                        Project: {activity.projectName}
                                    </p>

                                    {activity.action === 'status_changed' &&
                                        activity.oldStatus &&
                                        activity.newStatus && (
                                            <div className="activity-status-change">
                                                <span>{activity.oldStatus}</span>
                                                <span>→</span>
                                                <strong>{activity.newStatus}</strong>
                                            </div>
                                        )
                                    }

                                    <small className="activity-date">
                                        <Clock size={13} strokeWidth={2} />
                                        {formatActivityDate(activity.createdAt)}
                                    </small>
                                </div>
                            </div>
                        ))}

                    </div>
                ) : (
                    <p className="activity-message">
                        No recent activity yet. Task updates and comments will appear here.
                    </p>
                )}
            </div>

            {/* RECENT PROJECTS */}

            <div
                className="recent-projects"
                id="recent-projects"
            >
                <div className="section-heading">
                    <div>
                        <h3>Recent Projects</h3>
                        <p>Your latest project updates</p>
                    </div>

                    <button
                        type="button"
                        className="view-all-btn"
                        onClick={() => navigate('/projects')}
                    >
                        View All
                    </button>
                </div>

                <div className="project-list">
                    {recentProjects.map(project => (
                        <div
                            className="project-row"
                            key={project.id}
                        >
                            <div className="project-details">
                                <button
                                    type="button"
                                    className="project-open-button"
                                    onClick={() => navigate(`/projects/${project.id}`)}
                                >
                                    {project.name}
                                </button>

                                <p>{project.description}</p>
                            </div>

                            <div className="progress-area">
                                <div className="progress-track">
                                    <div
                                        className="progress-fill"
                                        style={{
                                            width: `${project.progress}%`
                                        }}
                                    />
                                </div>

                                <span>{project.progress}%</span>
                            </div>

                            <span className={`project-status ${toClassName(project.status)}`}>
                                {project.status}
                            </span>
                        </div>
                    ))}

                    {projects.length === 0 && (
                        <p className="no-projects">
                            No projects available. Create your first project!
                        </p>
                    )}
                </div>
            </div>

        </div>
    )
}

export default Dashboard
