
// Shared formatting and status helpers.
// Every page should use these so dates and statuses look the same everywhere.

const DAY_MS = 1000 * 60 * 60 * 24

// Task status values stored in the data, and the labels shown to users.
export const TASK_STATUS_LABELS = {
    Pending: 'Not Started',
    'In Progress': 'In Progress',
    Completed: 'Finished'
}

// Project status values.
export const PROJECT_STATUSES = ['Pending', 'In Progress', 'Completed']

// Task status value -> label.
export function taskStatusLabel(status) {
    return TASK_STATUS_LABELS[status] || status
}

// Turns a label into a CSS class.
export function toClassName(text) {
    return String(text || '')
        .toLowerCase()
        .replace(/\s+/g, '-')
}

// Gets year, month and day from supported date formats.
// Supports MongoDB ISO strings, YYYY-MM-DD strings and Date objects.
function getDateParts(value) {
    if (!value) return null

    // JavaScript Date object.
    if (value instanceof Date) {
        if (isNaN(value.getTime())) return null

        return {
            year: value.getUTCFullYear(),
            month: value.getUTCMonth() + 1,
            day: value.getUTCDate()
        }
    }

    // String returned by MongoDB, for example:
    // 2026-12-10T00:00:00.000Z
    // Also supports YYYY-MM-DD.
    if (typeof value === 'string') {
        const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/)

        if (match) {
            const year = Number(match[1])
            const month = Number(match[2])
            const day = Number(match[3])

            if (isRealDate(year, month, day)) {
                return { year, month, day }
            }

            return null
        }
    }

    // Fallback for other valid date values.
    const parsed = new Date(value)

    if (isNaN(parsed.getTime())) return null

    return {
        year: parsed.getUTCFullYear(),
        month: parsed.getUTCMonth() + 1,
        day: parsed.getUTCDate()
    }
}

// Checks whether year, month and day form a real calendar date.
function isRealDate(year, month, day) {
    if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
        return false
    }

    if (month < 1 || month > 12 || day < 1) {
        return false
    }

    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate()

    return day <= daysInMonth
}

// YYYY-MM-DD or MongoDB ISO date -> 10 Dec 2026.
export function formatDate(value) {
    const parts = getDateParts(value)

    if (!parts) return 'No date'

    const date = new Date(
        parts.year,
        parts.month - 1,
        parts.day
    )

    return date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    })
}

// Date -> DD/MM/YY for the task form.
export function toFormDate(value) {
    const parts = getDateParts(value)

    if (!parts) return ''

    const day = String(parts.day).padStart(2, '0')
    const month = String(parts.month).padStart(2, '0')
    const year = String(parts.year).slice(-2)

    return `${day}/${month}/${year}`
}

// DD/MM/YY -> YYYY-MM-DD.
export function fromFormDate(text) {
    if (typeof text !== 'string') return ''

    const match = text.match(/^(\d{2})\/(\d{2})\/(\d{2})$/)

    if (!match) return ''

    const day = Number(match[1])
    const month = Number(match[2])
    const shortYear = Number(match[3])

    const fullYear = shortYear <= 49
        ? 2000 + shortYear
        : 1900 + shortYear

    if (!isRealDate(fullYear, month, day)) {
        return ''
    }

    return `${fullYear}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

// Checks that text is a real DD/MM/YY date.
export function isValidFormDate(text) {
    return fromFormDate(text) !== ''
}

// Deadline label for a task.
export function getDeadlineStatus(dueDate, status) {
    if (status === 'Completed') {
        return 'Completed'
    }

    const parts = getDateParts(dueDate)

    if (!parts) {
        return 'No Due Date'
    }

    const today = new Date()

    const todayValue = Date.UTC(
        today.getFullYear(),
        today.getMonth(),
        today.getDate()
    )

    const dueValue = Date.UTC(
        parts.year,
        parts.month - 1,
        parts.day
    )

    const difference = Math.round((dueValue - todayValue) / DAY_MS)

    if (difference < 0) return 'Overdue'
    if (difference <= 3) return 'Due Soon'

    return 'On Track'
}

// Project status to set when the progress slider or status dropdown changes.
export function statusFromProgress(progress) {
    if (progress === 100) return 'Completed'
    if (progress > 0) return 'In Progress'
    return 'Pending'
}

// Progress to set when the status dropdown changes.
export function progressFromStatus(status, currentProgress) {
    if (status === 'Pending') return 0
    if (status === 'Completed') return 100
    return currentProgress
}
