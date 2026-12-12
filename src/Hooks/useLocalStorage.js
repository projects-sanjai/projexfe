
import { useEffect, useState } from 'react'

// Works like useState, but saves the value in localStorage
function useLocalStorage(key, initialValue) {

    const [value, setValue] = useState(() => {

        try {

            const stored = window.localStorage.getItem(key)

            if (stored === null) {
                return initialValue
            }

            try {
                return JSON.parse(stored)
            } catch {
                // Support values saved as plain strings
                return stored
            }

        } catch (error) {

            console.warn(
                `Could not read "${key}" from localStorage:`,
                error
            )

            return initialValue
        }
    })

    useEffect(() => {

        try {

            window.localStorage.setItem(
                key,
                JSON.stringify(value)
            )

        } catch (error) {

            console.warn(
                `Could not save "${key}" to localStorage:`,
                error
            )
        }

    }, [key, value])

    return [value, setValue]
}

export default useLocalStorage
