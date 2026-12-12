
import React, { useEffect, useState } from 'react'

import {
    Paperclip,
    Upload,
    Download,
    Trash2,
    FileText
} from 'lucide-react'

import API from '../config/api'
import { useAuth } from '../Context/AuthContext'
import { useToast } from './Toast'

function formatFileSize(bytes) {
    if (!bytes) return '0 KB'

    if (bytes < 1024 * 1024) {
        return `${(bytes / 1024).toFixed(1)} KB`
    }

    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function TaskAttachments({ taskId }) {

    const toast = useToast()
    const { user } = useAuth()

    const isAdmin = user?.role === 'admin'

    const [attachments, setAttachments] = useState([])
    const [selectedFiles, setSelectedFiles] = useState([])
    const [loading, setLoading] = useState(true)
    const [uploading, setUploading] = useState(false)
    const [downloadingId, setDownloadingId] = useState(null)

    // Load task attachments
    const fetchAttachments = async () => {

        try {

            setLoading(true)

            const response = await API.get(`/tasks/${taskId}`)

            const task = response.data.task || response.data

            setAttachments(task.attachments || [])

        } catch (error) {

            console.error('Attachment loading error:', error)

            toast.error(
                error.response?.data?.message ||
                'Could not load task attachments.'
            )

        } finally {

            setLoading(false)

        }

    }

    useEffect(() => {
        fetchAttachments()
    }, [taskId])

    // Select files
    const handleFileChange = (e) => {

        const files = Array.from(e.target.files || [])

        if (files.length > 10) {

            toast.error('You can upload a maximum of 10 files at a time.')

            e.target.value = ''
            setSelectedFiles([])

            return
        }

        const maxSize = 25 * 1024 * 1024

        const oversizedFile = files.find(
            file => file.size > maxSize
        )

        if (oversizedFile) {

            toast.error('Each file must be 25 MB or smaller.')

            e.target.value = ''
            setSelectedFiles([])

            return
        }

        setSelectedFiles(files)

    }

    // Upload attachments (Admin only)
    const handleUpload = async (e) => {

        e.preventDefault()

        if (!isAdmin) {
            toast.error('Only Admin can upload task attachments.')
            return
        }

        if (selectedFiles.length === 0) {
            toast.error('Please select at least one file.')
            return
        }

        try {

            setUploading(true)

            const formData = new FormData()

            selectedFiles.forEach(file => {
                formData.append('attachments', file)
            })

            await API.post(
                `/tasks/${taskId}/attachments`,
                formData,
                {
                    headers: {
                        'Content-Type': 'multipart/form-data'
                    }
                }
            )

            setSelectedFiles([])

            const fileInput = document.getElementById(
                `task-attachments-${taskId}`
            )

            if (fileInput) {
                fileInput.value = ''
            }

            await fetchAttachments()

            toast.success('Attachments uploaded successfully.')

        } catch (error) {

            console.error('Attachment upload error:', error)

            toast.error(
                error.response?.data?.message ||
                'Could not upload attachments.'
            )

        } finally {

            setUploading(false)

        }

    }

    // Download attachment (Admin and Team Member)
    const handleDownload = async (attachment) => {

        try {

            setDownloadingId(attachment._id)

            const response = await API.get(
                `/tasks/${taskId}/attachments/${attachment._id}`,
                {
                    responseType: 'blob'
                }
            )

            const fileUrl = window.URL.createObjectURL(
                new Blob([response.data], {
                    type: attachment.mimetype
                })
            )

            const link = document.createElement('a')

            link.href = fileUrl
            link.download = attachment.originalName

            document.body.appendChild(link)
            link.click()
            link.remove()

            window.URL.revokeObjectURL(fileUrl)

        } catch (error) {

            console.error('Attachment download error:', error)

            toast.error('Could not download this attachment.')

        } finally {

            setDownloadingId(null)

        }

    }

    // Delete attachment (Admin only)
    const handleDelete = async (attachment) => {

        if (!isAdmin) {
            toast.error('Only Admin can delete task attachments.')
            return
        }

        const confirmed = window.confirm(
            `Are you sure you want to delete "${attachment.originalName}"?`
        )

        if (!confirmed) return

        try {

            await API.delete(
                `/tasks/${taskId}/attachments/${attachment._id}`
            )

            setAttachments(prev =>
                prev.filter(item => item._id !== attachment._id)
            )

            toast.success('Attachment deleted successfully.')

        } catch (error) {

            console.error('Attachment delete error:', error)

            toast.error(
                error.response?.data?.message ||
                'Could not delete attachment.'
            )

        }

    }

    return (

        <div className="task-attachments">

            <div className="task-attachments-heading">

                <div>
                    <Paperclip size={19} />
                    <h3>Attachments</h3>
                </div>

                <span>
                    {attachments.length} Files
                </span>

            </div>

            {/* Upload Section - Admin Only */}

            {isAdmin && (

                <form
                    className="task-attachment-upload"
                    onSubmit={handleUpload}
                >

                    <input
                        id={`task-attachments-${taskId}`}
                        type="file"
                        multiple
                        accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.md,.rtf,.jpg,.jpeg,.png,.gif,.webp,.zip,.rar,.7z,.js,.jsx,.ts,.tsx,.html,.css,.scss,.json,.py,.java,.c,.cpp,.h,.cs,.php,.sql,.xml,.yml,.yaml,.sh"
                        onChange={handleFileChange}
                    />

                    <button
                        type="submit"
                        disabled={uploading || selectedFiles.length === 0}
                    >
                        <Upload size={17} />

                        {uploading ? 'Uploading...' : 'Upload Files'}
                    </button>

                    {selectedFiles.length > 0 && (
                        <small>
                            {selectedFiles.length} file(s) selected
                        </small>
                    )}

                </form>

            )}

            {/* Attachment List */}

            <div className="task-attachment-list">

                {loading ? (

                    <p className="task-attachment-empty">
                        Loading attachments...
                    </p>

                ) : attachments.length > 0 ? (

                    attachments.map(attachment => (

                        <div
                            className="task-attachment-item"
                            key={attachment._id}
                        >

                            <div className="task-attachment-file-info">

                                <FileText size={22} />

                                <div>

                                    <strong>
                                        {attachment.originalName}
                                    </strong>

                                    <small>
                                        {formatFileSize(attachment.size)}
                                        {' · '}
                                        {attachment.uploadedByName}
                                    </small>

                                </div>

                            </div>

                            <div className="task-attachment-actions">

                                <button
                                    type="button"
                                    title="Download file"
                                    disabled={
                                        downloadingId === attachment._id
                                    }
                                    onClick={() =>
                                        handleDownload(attachment)
                                    }
                                >
                                    <Download size={17} />
                                </button>

                                {/* Delete Button - Admin Only */}

                                {isAdmin && (

                                    <button
                                        type="button"
                                        title="Delete attachment"
                                        onClick={() =>
                                            handleDelete(attachment)
                                        }
                                    >
                                        <Trash2 size={17} />
                                    </button>

                                )}

                            </div>

                        </div>

                    ))

                ) : (

                    <p className="task-attachment-empty">
                        No attachments added yet.
                    </p>

                )}

            </div>

            {isAdmin ? (

                <small className="task-attachment-note">
                    Maximum 10 files per upload. Each file must be 25 MB or smaller.
                </small>

            ) : (

                <small className="task-attachment-note">
                    You can view and download files uploaded by Admin.
                    Submit your completed work through Task Submissions.
                </small>

            )}

        </div>

    )

}

export default TaskAttachments
