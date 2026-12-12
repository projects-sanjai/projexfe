
import React from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../Context/AuthContext'

function ProtectedRoute({ children, allowedRole }) {
    const { user, loading } = useAuth()

    if (loading) {
        return <div>Loading...</div>
    }

    // Both Admin and Team Member accounts use the same login page
    if (!user) {
        return <Navigate to="/login" replace />
    }

    // Prevent access to pages restricted to another account type
    if (allowedRole && user.role !== allowedRole) {
        return <Navigate to="/" replace />
    }

    return children
}

export default ProtectedRoute
