import React from 'react'
import './EmptyState.css'

function EmptyState({ icon: Icon, title, message, actionLabel, onAction }) {

    return (
        <div className="empty-state">

            {Icon && (
                <div className="empty-state-icon">
                    <Icon size={28} />
                </div>
            )}

            <h3>{title}</h3>

            {message && <p>{message}</p>}

            {actionLabel && onAction && (
                <button
                    type="button"
                    className="empty-state-action"
                    onClick={onAction}
                >
                    {actionLabel}
                </button>
            )}

        </div>
    )
}

export default EmptyState