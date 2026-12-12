import React, { useEffect, useRef } from 'react'
import { AlertTriangle } from 'lucide-react'
import './ConfirmDialog.css'

function ConfirmDialog({
    open,
    title,
    message,
    confirmLabel = 'Confirm',
    cancelLabel = 'Cancel',
    danger = false,
    onConfirm,
    onCancel
}) {

    const cancelRef = useRef(null)

    // Close on Escape and focus Cancel so an accidental Enter doesn't delete anything
    useEffect(() => {
        if (!open) return

        const onKeyDown = (e) => {
            if (e.key === 'Escape') onCancel()
        }

        window.addEventListener('keydown', onKeyDown)
        cancelRef.current?.focus()

        return () => window.removeEventListener('keydown', onKeyDown)
    }, [open, onCancel])

    if (!open) return null

    return (
        <div className="confirm-overlay" onClick={onCancel}>

            <div
                className="confirm-box"
                role="dialog"
                aria-modal="true"
                aria-labelledby="confirm-title"
                onClick={(e) => e.stopPropagation()}
            >

                <div className={`confirm-icon ${danger ? 'confirm-icon-danger' : ''}`}>
                    <AlertTriangle size={22} />
                </div>

                <h3 id="confirm-title">{title}</h3>

                <p>{message}</p>

                <div className="confirm-actions">

                    <button
                        type="button"
                        ref={cancelRef}
                        className="confirm-btn-cancel"
                        onClick={onCancel}
                    >
                        {cancelLabel}
                    </button>

                    <button
                        type="button"
                        className={`confirm-btn-ok ${danger ? 'confirm-btn-danger' : ''}`}
                        onClick={onConfirm}
                    >
                        {confirmLabel}
                    </button>

                </div>

            </div>

        </div>
    )
}

export default ConfirmDialog