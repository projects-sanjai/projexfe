
import './App.css'
import React, { useEffect, useState } from 'react'
import {
    BrowserRouter,
    Routes,
    Route,
    Outlet,
    Navigate
} from 'react-router-dom'

import useLocalStorage from './Hooks/useLocalStorage'
import { ToastProvider } from './Components/Toast'
import { AuthProvider, useAuth } from './Context/AuthContext'
import VerifyEmail from './Pages/VerifyEmail'

import API from './config/api'

import Leftbar from './Components/Leftbar'
import Navbar from './Components/Navbar'
import ProtectedRoute from './Components/ProtectedRoute'

import Dashboard from './Pages/Dashboard'
import Projects from './Pages/Projects'
import Tasks from './Pages/Tasks'
import KanbanBoard from './Pages/KanbanBoard'
import Calendar from './Pages/Calendar'
import TeamMembers from './Pages/TeamMembers'
import Settings from './Pages/Settings'
import ProjectDetails from './Pages/ProjectDetails'
import Analytics from './Pages/Analytics'
import ForgotPassword from './Pages/ForgotPassword'
import ResetPassword from './Pages/ResetPassword'

import Login from './Pages/Login'
import Signup from './Pages/Signup'


const STORAGE_KEYS = {
    name: 'projex:name',
    email: 'projex:email',
    role: 'projex:role',
    profilePicture: 'projex:profilePicture',
    notificationPrefs: 'projex:notificationPrefs',
    projects: 'projex:projects',
    tasks: 'projex:tasks'
}


const SEED_NOTIFICATION_PREFS = {
    task: true,
    project: true,
    deadlineReminders: true
}


const SEED_PROJECTS = [
    {
        id: 'p1',
        name: 'Website Redesign',
        description: 'Redesign the company website',
        status: 'In Progress',
        progress: 75
    },
    {
        id: 'p2',
        name: 'Mobile Application',
        description: 'Develop a mobile application',
        status: 'Completed',
        progress: 100
    },
    {
        id: 'p3',
        name: 'Marketing Campaign',
        description: 'Manage the marketing campaign',
        status: 'Pending',
        progress: 30
    },
    {
        id: 'p4',
        name: 'E-Commerce Website',
        description: 'Build an online shopping platform',
        status: 'In Progress',
        progress: 45
    }
]


const SEED_TASKS = [
    {
        name: 'Design Homepage',
        project: 'Website Redesign',
        assignedTo: 'Sanjai',
        description: 'Create a responsive homepage with navigation, banner, and footer sections.',
        priority: 'High',
        dueDate: '2026-12-10',
        status: 'In Progress',
        comments: []
    },
    {
        name: 'Create Login Page',
        project: 'Mobile Application',
        assignedTo: 'Arun',
        description: 'Design and develop a secure login page with email and password fields.',
        priority: 'Medium',
        dueDate: '2026-12-12',
        status: 'Pending',
        comments: []
    },
    {
        name: 'Prepare Marketing Content',
        project: 'Marketing Campaign',
        assignedTo: 'Priya',
        description: 'Prepare promotional content for social media and the marketing campaign.',
        priority: 'Low',
        dueDate: '2026-12-15',
        status: 'Completed',
        comments: []
    }
]


// Main application layout
function MainLayout({
    name,
    profilePicture,
    notificationPrefs
}) {
    const { user } = useAuth()

    const displayName = user?.name || name

    const displayRole = user?.designation || (
        user?.role === 'admin'
            ? 'Administrator'
            : 'Team Member'
    )

    const displayProfilePicture =
        user?.profilePicture ?? profilePicture

    return (
        <div className="app">

            <Leftbar />

            <div className="main-content">

                <Navbar
                    name={displayName}
                    role={displayRole}
                    profilePicture={displayProfilePicture}
                    notificationPrefs={notificationPrefs}
                />

                <Outlet />

            </div>

        </div>
    )
}


// Application routes and shared data
function AppContent() {

    const { user } = useAuth()

    // Profile
    const [name, setName] = useLocalStorage(
        STORAGE_KEYS.name,
        'Sanjai'
    )

    const [email, setEmail] = useLocalStorage(
        STORAGE_KEYS.email,
        'sanjai@gmail.com'
    )

    const [role, setRole] = useLocalStorage(
        STORAGE_KEYS.role,
        'Project Manager'
    )

    // Profile Picture
    const [profilePicture, setProfilePicture] = useLocalStorage(
        STORAGE_KEYS.profilePicture,
        ''
    )

    // Notification preferences
    const [notificationPrefs, setNotificationPrefs] = useLocalStorage(
        STORAGE_KEYS.notificationPrefs,
        SEED_NOTIFICATION_PREFS
    )

    // Migrate older notification preferences
    useEffect(() => {
        setNotificationPrefs(prev => ({
            task: prev?.task ?? true,
            project: prev?.project ?? true,
            deadlineReminders: prev?.deadlineReminders ?? true
        }))
    }, [setNotificationPrefs])


    // Projects
    const [projects, setProjects] = useLocalStorage(
        STORAGE_KEYS.projects,
        SEED_PROJECTS
    )


    // Tasks
    const [tasks, setTasks] = useLocalStorage(
        STORAGE_KEYS.tasks,
        SEED_TASKS
    )


    // Central MongoDB-backed team members
    const [members, setMembers] = useState([])

    useEffect(() => {

        let isMounted = true

        const fetchMembers = async () => {

            if (user?.role !== 'admin') {
                if (isMounted) {
                    setMembers([])
                }
                return
            }

            try {

                const response = await API.get('/users')

                const users = Array.isArray(response.data)
                    ? response.data
                    : response.data?.users || response.data?.members || []

                const formattedMembers = users.map(member => ({
                    ...member,
                    id: String(member.id || member._id || ''),
                    projects: Array.isArray(member.projects)
                        ? member.projects
                        : []
                }))

                if (isMounted) {
                    setMembers(formattedMembers)
                }

            } catch (error) {

                console.error(
                    'Failed to load team members:',
                    error.response?.data || error.message
                )

                if (isMounted) {
                    setMembers([])
                }

            }
        }

        fetchMembers()

        return () => {
            isMounted = false
        }

    }, [user?.role])


    return (
        <BrowserRouter>

            <Routes>

                {/* Shared Authentication Routes */}

                <Route
                    path="/login"
                    element={<Login />}
                />

                <Route
                    path="/signup"
                    element={<Signup />}
                />

                {/* Old Admin URLs redirect to shared pages */}

                <Route
                    path="/admin/login"
                    element={<Navigate to="/login" replace />}
                />

                <Route
                    path="/admin/register"
                    element={<Navigate to="/signup" replace />}
                />

                {/* Password and Email Verification */}

                <Route
                    path="/forgot-password"
                    element={<ForgotPassword />}
                />

                <Route
                    path="/reset-password/:token"
                    element={<ResetPassword />}
                />

                <Route
                    path="/verify-email/:token"
                    element={<VerifyEmail />}
                />


                {/* Protected Application Routes */}

                <Route
                    element={
                        <ProtectedRoute>
                            <MainLayout
                                name={name}
                                profilePicture={profilePicture}
                                notificationPrefs={notificationPrefs}
                            />
                        </ProtectedRoute>
                    }
                >

                    <Route
                        path="/"
                        element={
                            <Dashboard
                                projects={projects}
                                tasks={tasks}
                            />
                        }
                    />

                    <Route
                        path="/kanban"
                        element={<KanbanBoard />}
                    />

                    <Route
                        path="/calendar"
                        element={<Calendar />}
                    />

                    <Route
                        path="/analytics"
                        element={<Analytics />}
                    />


                    {/* Projects */}

                    <Route
                        path="/projects"
                        element={
                            <Projects
                                projects={projects}
                                setProjects={setProjects}
                            />
                        }
                    />

                    <Route
                        path="/projects/:id"
                        element={
                            <ProjectDetails
                                projects={projects}
                                setProjects={setProjects}
                            />
                        }
                    />


                    {/* Tasks */}

                    <Route
                        path="/tasks"
                        element={
                            <Tasks
                                tasks={tasks}
                                setTasks={setTasks}
                                projects={projects}
                                members={members}
                            />
                        }
                    />


                    {/* Admin-only Team Members */}

                    <Route
                        path="/team"
                        element={
                            <ProtectedRoute allowedRole="admin">
                                <TeamMembers
                                    projects={projects}
                                    members={members}
                                    setMembers={setMembers}
                                />
                            </ProtectedRoute>
                        }
                    />


                    {/* Settings */}

                    <Route
                        path="/settings"
                        element={
                            <Settings
                                name={name}
                                setName={setName}
                                email={email}
                                setEmail={setEmail}
                                role={role}
                                setRole={setRole}
                                profilePicture={profilePicture}
                                setProfilePicture={setProfilePicture}
                                notificationPrefs={notificationPrefs}
                                setNotificationPrefs={setNotificationPrefs}
                            />
                        }
                    />

                </Route>

                {/* Unknown URLs */}

                <Route
                    path="*"
                    element={<Navigate to="/" replace />}
                />

            </Routes>

        </BrowserRouter>
    )
}


// Root App
function App() {

    return (
        <ToastProvider>

            <AuthProvider>
                <AppContent />
            </AuthProvider>

        </ToastProvider>
    )
}

export default App
