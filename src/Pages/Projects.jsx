
import React, { useEffect, useState } from 'react'
import './Projects.css'
import { useNavigate } from 'react-router-dom'

import {
    Globe,
    Smartphone,
    Megaphone,
    ShoppingCart,
    FolderKanban,
    Plus,
    Search,
    SlidersHorizontal,
    ArrowUpRight,
    CalendarDays,
    ChevronLeft,
    ChevronRight
} from 'lucide-react'

import API from '../config/api'
import { useAuth } from '../Context/AuthContext'
import { useToast } from '../Components/Toast'
import EmptyState from '../Components/EmptyState'

function Projects({ projects = [], setProjects }) {

    const navigate = useNavigate()
    const toast = useToast()
    const { user } = useAuth()

    const isAdmin = user?.role === 'admin'

    const [showForm, setShowForm] = useState(false)
    const [projectName, setProjectName] = useState('')
    const [projectDescription, setProjectDescription] = useState('')
    const [projectDueDate, setProjectDueDate] = useState('')
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)

    // Search and filter states
    const [searchTerm, setSearchTerm] = useState('')
    const [statusFilter, setStatusFilter] = useState('All')
    const [sortBy, setSortBy] = useState('default')

    // Pagination
    const [currentPage, setCurrentPage] = useState(1)
    const projectsPerPage = 6

    // Search and filter projects
    const filteredProjects = projects.filter(project => {

        const search = searchTerm.toLowerCase().trim()

        const matchesSearch =
            project.name?.toLowerCase().includes(search) ||
            project.description?.toLowerCase().includes(search) ||
            project.status?.toLowerCase().includes(search)

        const matchesStatus =
            statusFilter === 'All' ||
            project.status === statusFilter

        return matchesSearch && matchesStatus
    })

    // Sort projects
    const sortedProjects = [...filteredProjects].sort((a, b) => {

        if (sortBy === 'name') {
            return (a.name || '').localeCompare(b.name || '')
        }

        if (sortBy === 'progress') {
            return Number(b.progress || 0) - Number(a.progress || 0)
        }

        if (sortBy === 'dueDate') {

            if (!a.dueDate && !b.dueDate) return 0
            if (!a.dueDate) return 1
            if (!b.dueDate) return -1

            return new Date(a.dueDate) - new Date(b.dueDate)
        }

        return 0
    })

    const totalPages = Math.ceil(
        sortedProjects.length / projectsPerPage
    )

    const startIndex = (currentPage - 1) * projectsPerPage

    const currentProjects = sortedProjects.slice(
        startIndex,
        startIndex + projectsPerPage
    )

    // Keep page valid when projects are added or removed
    useEffect(() => {

        if (totalPages === 0) {
            setCurrentPage(1)
        } else if (currentPage > totalPages) {
            setCurrentPage(totalPages)
        }

    }, [sortedProjects.length, totalPages, currentPage])

    // Reset pagination when search or filters change
    useEffect(() => {
        setCurrentPage(1)
    }, [searchTerm, statusFilter, sortBy])

    // Fetch projects from MongoDB
    useEffect(() => {

        const fetchProjects = async () => {

            try {
                setLoading(true)
                setError('')

                const response = await API.get('/projects')

                const projectList = Array.isArray(response.data)
                    ? response.data
                    : response.data.projects || []

                const formattedProjects = projectList.map(project => ({
                    ...project,
                    id: project._id || project.id,
                    name: project.name,
                    description: project.description || '',
                    status: project.status || 'Pending',
                    progress: project.progress || 0
                }))

                setProjects(formattedProjects)

            } catch (err) {

                console.error('Projects loading error:', err)

                setError(
                    err.response?.data?.message ||
                    'Unable to load projects.'
                )

            } finally {
                setLoading(false)
            }
        }

        fetchProjects()

    }, [setProjects])

    // Reset form
    const resetForm = () => {
        setProjectName('')
        setProjectDescription('')
        setProjectDueDate('')
        setError('')
        setShowForm(false)
    }

    // Clear search and filters
    const clearFilters = () => {
        setSearchTerm('')
        setStatusFilter('All')
        setSortBy('default')
        setCurrentPage(1)
    }

    // Create new project
    const handleCreateProject = async (e) => {

        e.preventDefault()

        const name = projectName.trim()
        const description = projectDescription.trim()

        if (!name || !description || !projectDueDate) {
            setError('Please enter a project name, description and due date.')
            return
        }

        if (projects.some(
            p => p.name.toLowerCase() === name.toLowerCase()
        )) {
            setError('A project with this name already exists.')
            return
        }

        try {

            setSaving(true)
            setError('')

            const response = await API.post('/projects', {
                name,
                description,
                dueDate: projectDueDate
            })

            const savedProject = response.data.project

            const formattedProject = {
                ...savedProject,
                id: savedProject._id || savedProject.id,
                name: savedProject.name,
                description: savedProject.description || '',
                status: savedProject.status || 'Pending',
                progress: savedProject.progress || 0
            }

            setProjects(prev => [...prev, formattedProject])

            setSearchTerm('')
            setStatusFilter('All')
            setSortBy('default')

            const newTotalPages = Math.ceil(
                (projects.length + 1) / projectsPerPage
            )

            setCurrentPage(newTotalPages)

            toast.success(`Project "${name}" created.`)

            resetForm()

        } catch (err) {

            console.error('Project creation error:', err)

            setError(
                err.response?.data?.message ||
                'Unable to create project. Please try again.'
            )

        } finally {
            setSaving(false)
        }
    }

    // Select project icon
    const getProjectIcon = (name) => {

        const project = (name || '').toLowerCase()

        if (project.includes('website')) return Globe
        if (project.includes('mobile')) return Smartphone
        if (project.includes('marketing')) return Megaphone
        if (project.includes('e-commerce')) return ShoppingCart

        return FolderKanban
    }

    const formatProjectDate = (date) => {

        if (!date) return 'No due date'

        const parsedDate = new Date(date)

        if (Number.isNaN(parsedDate.getTime())) {
            return 'No due date'
        }

        return parsedDate.toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        })
    }

    return (

        <div className="projects-page">

            {/* PREMIUM PAGE HEADING */}

            <div className="projects-heading">

                <div className="projects-heading-main">

                    <div className="projects-heading-icon">
                        <FolderKanban size={25} strokeWidth={2} />
                    </div>

                    <div className="projects-heading-content">
                        <span className="projects-eyebrow">
                            PLANNING
                        </span>

                        <h1>My Projects</h1>

                        <p>
                            Manage, organize and track your workspace projects.
                        </p>
                    </div>

                </div>

                {isAdmin && (
                    <button
                        type="button"
                        className="new-project-btn"
                        onClick={() => {
                            setError('')
                            setShowForm(true)
                        }}
                    >
                        <Plus size={18} />
                        New Project
                    </button>
                )}

            </div>

            {/* SEARCH AND FILTERS */}

            <div className="project-filters">

                <div className="project-search">
                    <Search size={18} />

                    <input
                        type="text"
                        placeholder="Search projects by name or description..."
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                    />
                </div>

                <div className="project-filter-select">
                    <SlidersHorizontal size={17} />

                    <select
                        value={statusFilter}
                        onChange={e => setStatusFilter(e.target.value)}
                    >
                        <option value="All">All Statuses</option>
                        <option value="Pending">Pending</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Completed">Completed</option>
                    </select>
                </div>

                <select
                    className="project-sort-select"
                    value={sortBy}
                    onChange={e => setSortBy(e.target.value)}
                >
                    <option value="default">Default Order</option>
                    <option value="name">Name: A to Z</option>
                    <option value="progress">Progress: Highest First</option>
                    <option value="dueDate">Due Date: Earliest First</option>
                </select>

                <button
                    type="button"
                    className="clear-filters-btn"
                    onClick={clearFilters}
                >
                    Clear Filters
                </button>

            </div>

            {/* PROJECT COUNT */}

            {!loading && (
                <div className="projects-results-info">
                    <span>
                        Showing <strong>{sortedProjects.length}</strong> of{' '}
                        <strong>{projects.length}</strong> projects
                    </span>
                </div>
            )}

            {/* CREATE PROJECT FORM */}

            {showForm && isAdmin && (

                <div className="project-form">

                    <div className="project-form-heading">
                        <div className="project-form-icon">
                            <Plus size={20} />
                        </div>

                        <div>
                            <h3>Create New Project</h3>
                            <p>Add a new project to your workspace.</p>
                        </div>
                    </div>

                    <form onSubmit={handleCreateProject}>

                        <label htmlFor="project-name">
                            Project Name
                        </label>

                        <input
                            id="project-name"
                            type="text"
                            placeholder="Enter project name"
                            value={projectName}
                            onChange={(e) => {
                                setProjectName(e.target.value)
                                setError('')
                            }}
                        />

                        <label htmlFor="project-description">
                            Project Description
                        </label>

                        <textarea
                            id="project-description"
                            placeholder="Describe your project"
                            value={projectDescription}
                            onChange={(e) => {
                                setProjectDescription(e.target.value)
                                setError('')
                            }}
                        />

                        <label htmlFor="project-due-date">
                            Due Date
                        </label>

                        <input
                            id="project-due-date"
                            type="date"
                            value={projectDueDate}
                            onChange={(e) => {
                                setProjectDueDate(e.target.value)
                                setError('')
                            }}
                            required
                        />

                        {error && (
                            <p className="project-form-error">
                                {error}
                            </p>
                        )}

                        <div className="project-form-actions">

                            <button
                                type="submit"
                                className="project-submit-btn"
                                disabled={saving}
                            >
                                {saving ? 'Creating...' : 'Create Project'}
                            </button>

                            <button
                                type="button"
                                className="project-cancel-btn"
                                onClick={resetForm}
                                disabled={saving}
                            >
                                Cancel
                            </button>

                        </div>

                    </form>

                </div>
            )}

            {/* LOADING AND ERROR */}

            {loading && (
                <div className="projects-loading">
                    <div className="projects-loader"></div>
                    <p>Loading projects...</p>
                </div>
            )}

            {error && !showForm && (
                <p className="projects-page-error">
                    {error}
                </p>
            )}

            {/* PROJECT CARDS */}

            {!loading && (

                <>

                    <div className="projects-list">

                        {currentProjects.map(project => {

                            const ProjectIcon = getProjectIcon(project.name)

                            const statusClass = (project.status || 'Pending')
                                .toLowerCase()
                                .replace(/\s+/g, '-')

                            const progress = Math.min(
                                100,
                                Math.max(0, Number(project.progress) || 0)
                            )

                            return (

                                <div
                                    className="project-card"
                                    key={project.id}
                                    role="button"
                                    tabIndex={0}
                                    onClick={() => navigate(`/projects/${project.id}`)}
                                    onKeyDown={e => {
                                        if (e.key === 'Enter' || e.key === ' ') {
                                            e.preventDefault()
                                            navigate(`/projects/${project.id}`)
                                        }
                                    }}
                                >

                                    <div className="project-card-glow"></div>

                                    <div className="project-card-content">

                                        <div className="project-card-top">

                                            <div className="project-icon">
                                                <ProjectIcon
                                                    size={23}
                                                    strokeWidth={2}
                                                />
                                            </div>

                                            <span className={`project-status ${statusClass}`}>
                                                <span className="status-dot"></span>
                                                {project.status}
                                            </span>

                                        </div>

                                        <div className="project-card-info">

                                            <h3>{project.name}</h3>

                                            <p>
                                                {project.description || 'No project description provided.'}
                                            </p>

                                        </div>

                                        <div className="project-card-divider"></div>

                                        <div className="project-progress-section">

                                            <div className="project-progress-info">
                                                <span>Project Progress</span>
                                                <strong>{progress}%</strong>
                                            </div>

                                            <div className="project-progress-track">

                                                <div
                                                    className={`project-progress-fill ${statusClass}`}
                                                    style={{ width: `${progress}%` }}
                                                ></div>

                                            </div>

                                        </div>

                                        <div className="project-card-footer">

                                            <div className="project-due-date">
                                                <CalendarDays size={15} />
                                                <span>
                                                    {formatProjectDate(project.dueDate)}
                                                </span>
                                            </div>

                                            <span className="project-view-link">
                                                View Project
                                                <ArrowUpRight size={16} />
                                            </span>

                                        </div>

                                    </div>

                                </div>

                            )

                        })}

                        {sortedProjects.length === 0 && (
                            <EmptyState
                                icon={FolderKanban}
                                title={
                                    projects.length === 0
                                        ? 'No projects yet'
                                        : 'No matching projects'
                                }
                                message={
                                    projects.length === 0
                                        ? 'Create your first project to start tracking progress and assigning tasks.'
                                        : 'Try another search or clear the filters.'
                                }
                                actionLabel={
                                    projects.length === 0
                                        ? (isAdmin ? '+ New Project' : undefined)
                                        : 'Clear Filters'
                                }
                                onAction={() => {
                                    if (projects.length === 0 && isAdmin) {
                                        setShowForm(true)
                                    } else {
                                        clearFilters()
                                    }
                                }}
                            />
                        )}

                    </div>

                    {/* PAGINATION */}

                    {sortedProjects.length > projectsPerPage && (

                        <div className="projects-pagination">

                            <button
                                type="button"
                                className="pagination-arrow"
                                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                                disabled={currentPage === 1}
                            >
                                <ChevronLeft size={17} />
                                Previous
                            </button>

                            <div className="pagination-pages">

                                {Array.from(
                                    { length: totalPages },
                                    (_, index) => index + 1
                                ).map(page => (

                                    <button
                                        type="button"
                                        key={page}
                                        className={`pagination-page ${
                                            currentPage === page ? 'active' : ''
                                        }`}
                                        onClick={() => setCurrentPage(page)}
                                    >
                                        {page}
                                    </button>

                                ))}

                            </div>

                            <button
                                type="button"
                                className="pagination-arrow"
                                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                                disabled={currentPage === totalPages}
                            >
                                Next
                                <ChevronRight size={17} />
                            </button>

                        </div>

                    )}

                    {sortedProjects.length > 0 && (
                        <p className="projects-pagination-info">
                            Showing {startIndex + 1}–{Math.min(
                                startIndex + projectsPerPage,
                                sortedProjects.length
                            )} of {sortedProjects.length} projects
                        </p>
                    )}

                </>

            )}

        </div>
    )
}

export default Projects
