import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import { CheckCircle, AlertCircle, Info, X } from 'lucide-react'
import './Toast.css'

const ToastContext = createContext(null)

const ICONS = {
    success: CheckCircle,
    error: AlertCircle,
    info: Info
}

export function ToastProvider({ children }) {

    const [toasts, setToasts] = useState([])
    const nextId = useRef(1)

    const dismiss = useCallback((id) => {
        setToasts(prev => prev.filter(t => t.id !== id))
    }, [])

    const show = useCallback((type, message, duration = 3500) => {
        const id = nextId.current++

        setToasts(prev => [...prev, { id, type, message }])

        setTimeout(() => dismiss(id), duration)
    }, [dismiss])

    // Errors stay a little longer so they can be read
    const api = useMemo(() => ({
        success: (message) => show('success', message),
        error: (message) => show('error', message, 5000),
        info: (message) => show('info', message)
    }), [show])

    return (
        <ToastContext.Provider value={api}>

            {children}

            <div className="projex-toast-stack" aria-live="polite">

                {toasts.map(t => {
                    const Icon = ICONS[t.type]

                    return (
                        <div
                            key={t.id}
                            className={`projex-toast projex-toast-${t.type}`}
                            role="status"
                        >

                            <Icon size={18} />

                            <span>{t.message}</span>

                            <button
                                type="button"
                                className="projex-toast-close"
                                onClick={() => dismiss(t.id)}
                                aria-label="Dismiss notification"
                            >
                                <X size={16} />
                            </button>

                        </div>
                    )
                })}

            </div>

        </ToastContext.Provider>
    )
}

export function useToast() {
    const ctx = useContext(ToastContext)

    if (!ctx) {
        throw new Error('useToast must be used inside ToastProvider')
    }

    return ctx
}