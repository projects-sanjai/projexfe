
import React, { createContext, useContext, useEffect, useState } from 'react'
import API from '../config/api'

const AuthContext = createContext()

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const checkLogin = async () => {
            const token = localStorage.getItem('token')

            if (!token) {
                setLoading(false)
                return
            }

            try {
                // Get authenticated account and permission role
                const response = await API.get('/auth/me')

                const authData =
                    response.data.user ||
                    response.data.admin ||
                    response.data

                const savedRole = localStorage.getItem('projex:role')

                const userRole = String(
                    authData.role ||
                    authData.accountType ||
                    savedRole ||
                    ''
                ).toLowerCase()

                // Get latest profile information
                let profileData = {}

                try {
                    const profileResponse = await API.get('/profile')
                    profileData = profileResponse.data?.user || {}
                } catch (profileError) {
                    console.error('Profile loading error:', profileError)
                }

                // Combine authentication and profile information
                const updatedUser = {
                    ...authData,
                    ...profileData,

                    // Keep the actual permission role
                    role: userRole,

                    name: profileData.name || authData.name || '',
                    email: profileData.email || authData.email || '',

                    designation:
                        profileData.designation ||
                        authData.designation ||
                        '',

                    profilePicture:
                        profileData.profilePicture !== undefined
                            ? profileData.profilePicture
                            : authData.profilePicture || ''
                }

                setUser(updatedUser)

                // Synchronize account information
                localStorage.setItem('projex:name', updatedUser.name)
                localStorage.setItem('projex:email', updatedUser.email)

                if (userRole) {
                    localStorage.setItem('projex:role', userRole)
                }

                localStorage.setItem(
                    'projex:profilePicture',
                    updatedUser.profilePicture
                )

            } catch (error) {
                console.error('Authentication error:', error)

                localStorage.removeItem('token')
                localStorage.removeItem('projex:name')
                localStorage.removeItem('projex:email')
                localStorage.removeItem('projex:role')
                localStorage.removeItem('projex:profilePicture')

                setUser(null)
            } finally {
                setLoading(false)
            }
        }

        checkLogin()
    }, [])

    return (
        <AuthContext.Provider value={{ user, setUser, loading }}>
            {children}
        </AuthContext.Provider>
    )
}

export function useAuth() {
    return useContext(AuthContext)
}
