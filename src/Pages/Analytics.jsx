
import React, { useEffect, useState } from 'react'

import {
    PieChart,
    Pie,
    Cell,
    Tooltip,
    Legend,
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid
} from 'recharts'

import {
    FolderKanban,
    ListTodo,
    Clock,
    TrendingUp,
    RefreshCw,
    Target,
    CheckCircle2,
    AlertTriangle,
    Activity,
    CalendarDays,
    Filter
} from 'lucide-react'

import API from '../config/api'
import { useAuth } from '../Context/AuthContext'

import './Analytics.css'

const COLORS = ['#16A34A', '#EA580C', '#64748B']

const DATE_FILTER_KEY = 'projex_analytics_date_filter'

function Analytics() {
    const { user } = useAuth()
    const isAdmin = user?.role === 'admin'

    const [analytics, setAnalytics] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [refreshing, setRefreshing] = useState(false)

    // Restore saved date filter
    const [savedDates] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem(DATE_FILTER_KEY)) || {}
        } catch {
            return {}
        }
    })

    const [startDate, setStartDate] = useState(savedDates.startDate || '')
    const [endDate, setEndDate] = useState(savedDates.endDate || '')

    const [appliedStartDate, setAppliedStartDate] = useState(savedDates.startDate || '')
    const [appliedEndDate, setAppliedEndDate] = useState(savedDates.endDate || '')

    const [dateError, setDateError] = useState('')

    const getNumber = (value) => {
        const number = Number(value)
        return Number.isFinite(number) ? number : 0
    }

    // Load analytics
    const loadAnalytics = async (
        isRefresh = false,
        selectedStartDate = appliedStartDate,
        selectedEndDate = appliedEndDate
    ) => {
        try {
            if (isRefresh) {
                setRefreshing(true)
            } else {
                setLoading(true)
            }

            setError('')

            const params = {}

            if (selectedStartDate && selectedEndDate) {
                params.startDate = selectedStartDate
                params.endDate = selectedEndDate
            }

            const response = await API.get('/dashboard/analytics', {
                params
            })

            const data = response.data?.analytics || response.data
            setAnalytics(data)

        } catch (err) {
            console.error('Analytics error:', err)

            setError(
                err.response?.data?.message ||
                'Unable to load analytics.'
            )

        } finally {
            setLoading(false)
            setRefreshing(false)
        }
    }

    // Load saved filter on page refresh
    useEffect(() => {
        loadAnalytics(
            false,
            savedDates.startDate || '',
            savedDates.endDate || ''
        )
    }, [])

    // Apply date filter
    const applyDateFilter = () => {
        setDateError('')

        if (!startDate || !endDate) {
            setDateError('Please select both start and end dates.')
            return
        }

        if (startDate > endDate) {
            setDateError('Start date cannot be after end date.')
            return
        }

        setAppliedStartDate(startDate)
        setAppliedEndDate(endDate)

        localStorage.setItem(
            DATE_FILTER_KEY,
            JSON.stringify({
                startDate,
                endDate
            })
        )

        loadAnalytics(false, startDate, endDate)
    }

    // Clear date filter
    const clearDateFilter = () => {
        setStartDate('')
        setEndDate('')
        setAppliedStartDate('')
        setAppliedEndDate('')
        setDateError('')

        localStorage.removeItem(DATE_FILTER_KEY)

        loadAnalytics(false, '', '')
    }

    if (loading) {
        return (
            <div className="analytics-loading">
                <RefreshCw size={26} className="analytics-spinner" />
                <p>Loading analytics...</p>
            </div>
        )
    }

    if (error) {
        return (
            <div className="analytics-error">
                <AlertTriangle size={28} />
                <p>{error}</p>

                <button onClick={() => loadAnalytics()}>
                    <RefreshCw size={16} />
                    Try Again
                </button>
            </div>
        )
    }

    if (!analytics) return null

    const projectStatus = analytics.projectStatus || {}
    const taskStatus = analytics.taskStatus || {}

    const totalProjects = getNumber(projectStatus.total)
    const totalTasks = getNumber(taskStatus.total)

    const completedProjects = getNumber(projectStatus.completed)
    const completedTasks = getNumber(taskStatus.completed)

    const inProgressProjects = getNumber(projectStatus.inProgress)
    const inProgressTasks = getNumber(taskStatus.inProgress)

    const pendingProjects = getNumber(projectStatus.pending)
    const pendingTasks = getNumber(taskStatus.pending)

    const overdueTasks = getNumber(analytics.overdueTasks)

    const monthlyTrends = Array.isArray(analytics.monthlyTrends)
        ? analytics.monthlyTrends
        : []

    const teamPerformance = Array.isArray(analytics.teamPerformance)
        ? analytics.teamPerformance
        : []

    const projectProgress = Array.isArray(analytics.projectProgress)
        ? analytics.projectProgress
        : []

    const projectCompletion = totalProjects > 0
        ? Math.round((completedProjects / totalProjects) * 100)
        : 0

    const taskCompletion = totalTasks > 0
        ? Math.round((completedTasks / totalTasks) * 100)
        : 0

    const projectData = [
        { name: 'Completed', value: completedProjects },
        { name: 'In Progress', value: inProgressProjects },
        { name: 'Pending', value: pendingProjects }
    ]

    const taskData = [
        { name: 'Completed', value: completedTasks },
        { name: 'In Progress', value: inProgressTasks },
        { name: 'Pending', value: pendingTasks }
    ]

    const CustomTooltip = ({ active, payload }) => {
        if (active && payload && payload.length) {
            return (
                <div className="analytics-custom-tooltip">
                    <strong>{payload[0].name}</strong>
                    <p>{payload[0].value} items</p>
                </div>
            )
        }

        return null
    }

    const getCompletionRate = (member) => {
        const assigned = getNumber(member.assignedTasks)
        const completed = getNumber(member.completedTasks)

        return assigned > 0
            ? Math.min(100, Math.round((completed / assigned) * 100))
            : 0
    }

    return (
        <div className="analytics-page">

            {/* PREMIUM CLEAN HEADER */}

            <div className="analytics-header">

                <div className="analytics-heading-main">

                    <div className="analytics-heading-icon">
                        <Activity size={25} strokeWidth={2} />
                    </div>

                    <div className="analytics-heading-content">

                        <span className="analytics-page-eyebrow">
                            INSIGHTS
                        </span>

                        <div className="analytics-title-row">
                            <h1>Analytics Overview</h1>

                            <span className="analytics-live-badge">
                                <span></span>
                                Live Insights
                            </span>
                        </div>

                        <p>
                            Monitor workspace performance, track project progress,
                            and discover meaningful productivity insights.
                        </p>

                    </div>

                </div>

                <button
                    className="analytics-refresh"
                    onClick={() => loadAnalytics(true)}
                    disabled={refreshing}
                >
                    <RefreshCw
                        size={17}
                        className={refreshing ? 'analytics-spinner' : ''}
                    />

                    {refreshing ? 'Refreshing...' : 'Refresh'}
                </button>

            </div>

            {/* DATE RANGE FILTER */}

            <div className="analytics-date-filter">

                <div className="analytics-date-filter-heading">

                    <div className="analytics-date-filter-icon">
                        <CalendarDays size={20} />
                    </div>

                    <div>
                        <h3>Date Range Filter</h3>
                        <p>Filter analytics using project and task creation dates.</p>
                    </div>

                </div>

                <div className="analytics-date-filter-controls">

                    <div className="analytics-date-field">
                        <label htmlFor="analytics-start-date">
                            Start Date
                        </label>

                        <input
                            id="analytics-start-date"
                            type="date"
                            value={startDate}
                            max={endDate || undefined}
                            onChange={(e) => setStartDate(e.target.value)}
                        />
                    </div>

                    <div className="analytics-date-field">
                        <label htmlFor="analytics-end-date">
                            End Date
                        </label>

                        <input
                            id="analytics-end-date"
                            type="date"
                            value={endDate}
                            min={startDate || undefined}
                            onChange={(e) => setEndDate(e.target.value)}
                        />
                    </div>

                    <button
                        className="analytics-filter-button"
                        onClick={applyDateFilter}
                        disabled={refreshing}
                    >
                        <Filter size={16} />
                        Apply Filter
                    </button>

                    <button
                        type="button"
                        className="analytics-clear-button"
                        onClick={clearDateFilter}
                        disabled={
                            !startDate &&
                            !endDate &&
                            !appliedStartDate &&
                            !appliedEndDate
                        }
                    >
                        Clear
                    </button>

                </div>

                {dateError && (
                    <p className="analytics-date-error">
                        {dateError}
                    </p>
                )}

                <div className="analytics-date-info">
                    {appliedStartDate && appliedEndDate
                        ? `Showing data from ${appliedStartDate} to ${appliedEndDate}`
                        : 'Showing the default last 6 months of analytics'}
                </div>

            </div>

            {/* SUMMARY CARDS */}

            <div className="analytics-summary">

                <div className="analytics-card">
                    <div className="analytics-card-icon">
                        <FolderKanban size={23} />
                    </div>

                    <div className="analytics-card-content">
                        <span>Total Projects</span>
                        <h2>{totalProjects}</h2>
                        <small>{completedProjects} completed</small>
                    </div>
                </div>

                <div className="analytics-card">
                    <div className="analytics-card-icon">
                        <ListTodo size={23} />
                    </div>

                    <div className="analytics-card-content">
                        <span>Total Tasks</span>
                        <h2>{totalTasks}</h2>
                        <small>{completedTasks} completed</small>
                    </div>
                </div>

                <div className="analytics-card">
                    <div className="analytics-card-icon">
                        <Clock size={23} />
                    </div>

                    <div className="analytics-card-content">
                        <span>Overdue Tasks</span>
                        <h2>{overdueTasks}</h2>
                        <small>Requires attention</small>
                    </div>
                </div>

                <div className="analytics-card">
                    <div className="analytics-card-icon">
                        <TrendingUp size={23} />
                    </div>

                    <div className="analytics-card-content">
                        <span>Completed Tasks</span>
                        <h2>{completedTasks}</h2>
                        <small>{taskCompletion}% completion rate</small>
                    </div>
                </div>

            </div>

            {/* COMPLETION OVERVIEW */}

            <div className="analytics-overview-grid">

                <div className="analytics-overview-card">
                    <div className="analytics-overview-heading">
                        <div className="analytics-overview-icon">
                            <Target size={20} />
                        </div>

                        <div>
                            <h3>Project Completion</h3>
                            <p>Overall project progress</p>
                        </div>
                    </div>

                    <div className="analytics-overview-value">
                        <strong>{projectCompletion}%</strong>
                        <span>{completedProjects} / {totalProjects} projects</span>
                    </div>

                    <div className="analytics-overview-track">
                        <div
                            className="analytics-overview-fill orange-fill"
                            style={{ width: `${projectCompletion}%` }}
                        />
                    </div>
                </div>

                <div className="analytics-overview-card">
                    <div className="analytics-overview-heading">
                        <div className="analytics-overview-icon">
                            <CheckCircle2 size={20} />
                        </div>

                        <div>
                            <h3>Task Completion</h3>
                            <p>Overall task progress</p>
                        </div>
                    </div>

                    <div className="analytics-overview-value">
                        <strong>{taskCompletion}%</strong>
                        <span>{completedTasks} / {totalTasks} tasks</span>
                    </div>

                    <div className="analytics-overview-track">
                        <div
                            className="analytics-overview-fill orange-fill"
                            style={{ width: `${taskCompletion}%` }}
                        />
                    </div>
                </div>

            </div>

            {/* PROJECT-WISE PROGRESS */}

            <div className="analytics-chart-card analytics-project-progress-card">

                <div className="analytics-section-heading">
                    <div>
                        <h3>Project-wise Progress</h3>
                        <p>Compare progress across individual projects</p>
                    </div>

                    <span>{projectProgress.length} Projects</span>
                </div>

                {projectProgress.length === 0 ? (
                    <p className="analytics-empty">
                        No project progress data available
                    </p>
                ) : (
                    <div className="analytics-project-progress-list">

                        {projectProgress.map((project) => {
                            const progress = Math.min(
                                100,
                                Math.max(0, getNumber(project.progress))
                            )

                            return (
                                <div
                                    className="analytics-project-progress-item"
                                    key={project._id}
                                >

                                    <div className="analytics-project-progress-info">
                                        <strong>{project.name}</strong>

                                        <span>{progress}%</span>
                                    </div>

                                    <div className="analytics-project-progress-track">
                                        <div
                                            className="analytics-project-progress-fill"
                                            style={{ width: `${progress}%` }}
                                        />
                                    </div>

                                    <small>
                                        {project.status || 'Status unavailable'}
                                    </small>

                                </div>
                            )
                        })}

                    </div>
                )}

            </div>

            {/* STATUS CHARTS */}

            <div className="analytics-chart-grid">

                <div className="analytics-chart-card">
                    <div className="analytics-section-heading">
                        <div>
                            <h3>Project Status</h3>
                            <p>Distribution of all projects</p>
                        </div>

                        <span>{totalProjects} Projects</span>
                    </div>

                    {totalProjects === 0 ? (
                        <p className="analytics-empty">
                            No project data available
                        </p>
                    ) : (
                        <ResponsiveContainer width="100%" height={280}>
                            <PieChart>
                                <Pie
                                    data={projectData}
                                    dataKey="value"
                                    nameKey="name"
                                    cx="50%"
                                    cy="45%"
                                    outerRadius={90}
                                    innerRadius={55}
                                    paddingAngle={4}
                                    label={({ percent }) =>
                                        `${(percent * 100).toFixed(0)}%`
                                    }
                                >
                                    {projectData.map((entry, index) => (
                                        <Cell
                                            key={entry.name}
                                            fill={COLORS[index]}
                                            stroke="white"
                                            strokeWidth={3}
                                        />
                                    ))}
                                </Pie>

                                <Tooltip content={<CustomTooltip />} />
                                <Legend verticalAlign="bottom" />
                            </PieChart>
                        </ResponsiveContainer>
                    )}
                </div>

                <div className="analytics-chart-card">
                    <div className="analytics-section-heading">
                        <div>
                            <h3>Task Status</h3>
                            <p>Distribution of all tasks</p>
                        </div>

                        <span>{totalTasks} Tasks</span>
                    </div>

                    {totalTasks === 0 ? (
                        <p className="analytics-empty">
                            No task data available
                        </p>
                    ) : (
                        <ResponsiveContainer width="100%" height={280}>
                            <PieChart>
                                <Pie
                                    data={taskData}
                                    dataKey="value"
                                    nameKey="name"
                                    cx="50%"
                                    cy="45%"
                                    outerRadius={90}
                                    innerRadius={55}
                                    paddingAngle={4}
                                    label={({ percent }) =>
                                        `${(percent * 100).toFixed(0)}%`
                                    }
                                >
                                    {taskData.map((entry, index) => (
                                        <Cell
                                            key={entry.name}
                                            fill={COLORS[index]}
                                            stroke="white"
                                            strokeWidth={3}
                                        />
                                    ))}
                                </Pie>

                                <Tooltip content={<CustomTooltip />} />
                                <Legend verticalAlign="bottom" />
                            </PieChart>
                        </ResponsiveContainer>
                    )}
                </div>

            </div>

            {/* MONTHLY PERFORMANCE */}

            <div className="analytics-chart-card analytics-trend-card">
                <div className="analytics-section-heading">
                    <div>
                        <h3>Monthly Performance</h3>
                        <p>Project and task activity over time</p>
                    </div>

                    <span>
                        {appliedStartDate && appliedEndDate
                            ? `${appliedStartDate} to ${appliedEndDate}`
                            : 'Last 6 Months'}
                    </span>
                </div>

                {monthlyTrends.length === 0 ? (
                    <p className="analytics-empty">
                        No monthly performance data available
                    </p>
                ) : (
                    <ResponsiveContainer width="100%" height={320}>
                        <BarChart
                            data={monthlyTrends}
                            margin={{
                                top: 15,
                                right: 15,
                                left: 0,
                                bottom: 5
                            }}
                            barGap={8}
                        >
                            <CartesianGrid
                                strokeDasharray="3 3"
                                vertical={false}
                                stroke="#EAE2D9"
                            />

                            <XAxis
                                dataKey="month"
                                tick={{ fill: '#78716C', fontSize: 12 }}
                                axisLine={false}
                                tickLine={false}
                            />

                            <YAxis
                                allowDecimals={false}
                                tick={{ fill: '#78716C', fontSize: 12 }}
                                axisLine={false}
                                tickLine={false}
                            />

                            <Tooltip content={<CustomTooltip />} />
                            <Legend />

                            <Bar
                                dataKey="projects"
                                name="Projects"
                                fill="#EA580C"
                                radius={[6, 6, 0, 0]}
                                maxBarSize={45}
                            />

                            <Bar
                                dataKey="tasks"
                                name="Tasks"
                                fill="#64748B"
                                radius={[6, 6, 0, 0]}
                                maxBarSize={45}
                            />
                        </BarChart>
                    </ResponsiveContainer>
                )}
            </div>

            {/* STATUS BREAKDOWN */}

            <div className="analytics-breakdown-card">
                <div className="analytics-section-heading">
                    <div>
                        <h3>Workspace Status Breakdown</h3>
                        <p>Current distribution of work</p>
                    </div>

                    <Activity size={21} />
                </div>

                <div className="analytics-breakdown-grid">

                    <div className="analytics-breakdown-item">
                        <span className="breakdown-dot green-dot"></span>

                        <div>
                            <strong>Completed</strong>
                            <small>
                                {completedProjects} projects / {completedTasks} tasks
                            </small>
                        </div>
                    </div>

                    <div className="analytics-breakdown-item">
                        <span className="breakdown-dot orange-dot"></span>

                        <div>
                            <strong>In Progress</strong>
                            <small>
                                {inProgressProjects} projects / {inProgressTasks} tasks
                            </small>
                        </div>
                    </div>

                    <div className="analytics-breakdown-item">
                        <span className="breakdown-dot gray-dot"></span>

                        <div>
                            <strong>Pending</strong>
                            <small>
                                {pendingProjects} projects / {pendingTasks} tasks
                            </small>
                        </div>
                    </div>

                </div>
            </div>

            {/* ADMIN TEAM PERFORMANCE */}

            {isAdmin && (
                <div className="analytics-team-card">
                    <div className="analytics-section-heading">
                        <div>
                            <h3>Team Performance</h3>
                            <p>Task completion across team members</p>
                        </div>

                        <span>{teamPerformance.length} Members</span>
                    </div>

                    {teamPerformance.length === 0 ? (
                        <p className="analytics-empty">
                            No team members available
                        </p>
                    ) : (
                        <div className="analytics-table-wrapper">
                            <table className="analytics-table">
                                <thead>
                                    <tr>
                                        <th>Team Member</th>
                                        <th>Assigned Tasks</th>
                                        <th>Completed Tasks</th>
                                        <th>Completion Rate</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {teamPerformance.map((member, index) => {
                                        const rate = getCompletionRate(member)

                                        return (
                                            <tr key={member.id || member._id || index}>
                                                <td>
                                                    <strong>
                                                        {member.name || 'Unknown Member'}
                                                    </strong>

                                                    <small>
                                                        {member.email || 'No email'}
                                                    </small>
                                                </td>

                                                <td>
                                                    {getNumber(member.assignedTasks)}
                                                </td>

                                                <td>
                                                    {getNumber(member.completedTasks)}
                                                </td>

                                                <td>
                                                    <div className="analytics-progress">
                                                        <div className="analytics-progress-track">
                                                            <div
                                                                className="analytics-progress-fill"
                                                                style={{
                                                                    width: `${rate}%`
                                                                }}
                                                            />
                                                        </div>

                                                        <span>{rate}%</span>
                                                    </div>
                                                </td>
                                            </tr>
                                        )
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}

        </div>
    )
}

export default Analytics
