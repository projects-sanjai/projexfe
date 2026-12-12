import React, { useEffect, useState } from 'react'
import { FileText, FileArchive, Globe, Upload, Download, ExternalLink, CheckCircle2, RotateCcw, XCircle } from 'lucide-react'
import API from '../config/api'
import { useAuth } from '../Context/AuthContext'
import { useToast } from '../Components/Toast'
import './TaskSubmissions.css'

const formatBytes = bytes => {
    if (!bytes) return '0 KB'
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

const formatDateTime = value => value ? new Date(value).toLocaleString() : ''

const statusClass = status => String(status || '').toLowerCase().replaceAll(' ', '-')

function TaskSubmissions({ taskId }) {
    const { user } = useAuth()
    const toast = useToast()
    const isAdmin = user?.role === 'admin'

    const [submissions, setSubmissions] = useState([])
    const [loading, setLoading] = useState(true)
    const [uploading, setUploading] = useState(false)
    const [remarks, setRemarks] = useState('')
    const [githubUrl, setGithubUrl] = useState('')
    const [selectedFiles, setSelectedFiles] = useState([])
    const [feedback, setFeedback] = useState({})
    const [reviewingId, setReviewingId] = useState('')

    const loadSubmissions = async () => {
        try {
            const response = await API.get(`/tasks/${taskId}/submissions`)
            setSubmissions(Array.isArray(response.data) ? response.data : [])
        } catch (error) {
            console.error('Task submissions loading error:', error)
            toast.error(error.response?.data?.message || 'Unable to load task submissions.')
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        setLoading(true)
        loadSubmissions()
        // Reload when the selected task changes.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [taskId])

    const latestSubmission = submissions[0]
    const canSubmit = !isAdmin && (
        !latestSubmission || latestSubmission.status === 'Changes Requested'
    )

    const handleSubmit = async event => {
        event.preventDefault()

        if (selectedFiles.length === 0 && !githubUrl.trim()) {
            toast.error('Upload at least one file or provide a GitHub repository URL.')
            return
        }

        const formData = new FormData()
        formData.append('remarks', remarks.trim())
        formData.append('githubUrl', githubUrl.trim())
        selectedFiles.forEach(file => formData.append('files', file))

        try {
            setUploading(true)
            const response = await API.post(`/tasks/${taskId}/submissions`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            })
            toast.success(response.data?.message || 'Task work submitted successfully.')
            setRemarks('')
            setGithubUrl('')
            setSelectedFiles([])
            const fileInput = document.getElementById(`submission-files-${taskId}`)
            if (fileInput) fileInput.value = ''
            await loadSubmissions()
        } catch (error) {
            console.error('Task submission error:', error)
            toast.error(error.response?.data?.message || 'Unable to submit task work.')
        } finally {
            setUploading(false)
        }
    }

    const downloadFile = async (submission, file) => {
        try {
            const response = await API.get(
                `/tasks/${taskId}/submissions/${submission._id}/files/${file._id}`,
                { responseType: 'blob' }
            )
            const blobUrl = window.URL.createObjectURL(new Blob([response.data]))
            const anchor = document.createElement('a')
            anchor.href = blobUrl
            anchor.download = file.originalName
            document.body.appendChild(anchor)
            anchor.click()
            anchor.remove()
            window.URL.revokeObjectURL(blobUrl)
        } catch (error) {
            console.error('Submission file download error:', error)
            toast.error(error.response?.data?.message || 'Unable to download this file.')
        }
    }

    const reviewSubmission = async (submissionId, status) => {
        const reviewFeedback = (feedback[submissionId] || '').trim()
        if (status !== 'Approved' && !reviewFeedback) {
            toast.error('Add feedback before requesting changes or rejecting the submission.')
            return
        }

        try {
            setReviewingId(submissionId)
            await API.patch(`/tasks/${taskId}/submissions/${submissionId}/review`, {
                status,
                feedback: reviewFeedback
            })
            toast.success(status === 'Approved' ? 'Submission approved.' : status === 'Changes Requested' ? 'Changes requested successfully.' : 'Submission rejected.')
            await loadSubmissions()
        } catch (error) {
            console.error('Submission review error:', error)
            toast.error(error.response?.data?.message || 'Unable to review submission.')
        } finally {
            setReviewingId('')
        }
    }

    return (
        <section className="task-submissions">
            <div className="task-submissions-heading">
                <div>
                    <h3>Task Submissions</h3>
                    <p>Submit documents or source code for Admin review.</p>
                </div>
                <span>{submissions.length} {submissions.length === 1 ? 'submission' : 'submissions'}</span>
            </div>

            {!isAdmin && canSubmit && (
                <form className="submission-form" onSubmit={handleSubmit}>
                    <label>
                        Description / Remarks
                        <textarea
                            rows="3"
                            maxLength={5000}
                            value={remarks}
                            onChange={event => setRemarks(event.target.value)}
                            placeholder="Briefly describe the work you completed..."
                        />
                    </label>

                    <label>
                        GitHub Repository URL (optional)
                        <div className="submission-github-input">
                            <Globe size={17} />
                            <input
                                type="url"
                                value={githubUrl}
                                onChange={event => setGithubUrl(event.target.value)}
                                placeholder="https://github.com/username/repository"
                            />
                        </div>
                    </label>

                    <label>
                        Attach Documents / Code Files
                        <div className="submission-file-picker">
                            <input
                                id={`submission-files-${taskId}`}
                                type="file"
                                multiple
                                accept=".zip,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.md,.rtf,.jpg,.jpeg,.png,.webp,.js,.jsx,.ts,.tsx,.html,.css,.scss,.json,.py,.java,.c,.cpp,.h,.cs,.php,.sql,.xml,.yml,.yaml,.sh"
                                onChange={event => setSelectedFiles(Array.from(event.target.files || []))}
                            />
                            <span><Upload size={17} /> Choose files</span>
                            <small>Up to 10 files · 25 MB each · ZIP, documents, images and source code</small>
                        </div>
                    </label>

                    {selectedFiles.length > 0 && (
                        <div className="submission-selected-files">
                            {selectedFiles.map((file, index) => (
                                <div key={`${file.name}-${index}`}>
                                    <FileText size={15} />
                                    <span>{file.name}</span>
                                    <small>{formatBytes(file.size)}</small>
                                </div>
                            ))}
                        </div>
                    )}

                    <button className="submission-primary-button" type="submit" disabled={uploading}>
                        <Upload size={16} /> {uploading ? 'Submitting...' : latestSubmission ? 'Resubmit Work' : 'Submit Work'}
                    </button>
                </form>
            )}

            {!isAdmin && latestSubmission && !canSubmit && (
                <div className="submission-notice">
                    {latestSubmission.status === 'Approved'
                        ? 'Your work has been approved.'
                        : latestSubmission.status === 'Rejected'
                            ? 'This submission was rejected. Contact your Admin if you need clarification.'
                            : 'Your latest submission is waiting for Admin review.'}
                </div>
            )}

            <div className="submission-history">
                <h4>Submission History</h4>
                {loading ? (
                    <p className="submission-empty">Loading submissions...</p>
                ) : submissions.length === 0 ? (
                    <p className="submission-empty">No work has been submitted yet.</p>
                ) : submissions.map(submission => (
                    <article className="submission-card" key={submission._id}>
                        <div className="submission-card-top">
                            <div>
                                <strong>Attempt {submission.attempt}</strong>
                                {isAdmin && <small>Submitted by {submission.submittedByName}</small>}
                                <small>{formatDateTime(submission.createdAt)}</small>
                            </div>
                            <span className={`submission-status ${statusClass(submission.status)}`}>{submission.status}</span>
                        </div>

                        {submission.remarks && <p className="submission-remarks">{submission.remarks}</p>}

                        {submission.githubUrl && (
                            <a className="submission-github-link" href={submission.githubUrl} target="_blank" rel="noreferrer">
                                <Globe size={16} /> Open GitHub Repository <ExternalLink size={14} />
                            </a>
                        )}

                        {submission.files?.length > 0 && (
                            <div className="submission-files-list">
                                {submission.files.map(file => (
                                    <button type="button" key={file._id} onClick={() => downloadFile(submission, file)}>
                                        {file.originalName.toLowerCase().endsWith('.zip') ? <FileArchive size={16} /> : <FileText size={16} />}
                                        <span>{file.originalName}</span>
                                        <small>{formatBytes(file.size)}</small>
                                        <Download size={15} />
                                    </button>
                                ))}
                            </div>
                        )}

                        {submission.reviewFeedback && (
                            <div className="submission-feedback">
                                <strong>Admin feedback · {submission.reviewedByName || 'Admin'}</strong>
                                <p>{submission.reviewFeedback}</p>
                                {submission.reviewedAt && <small>{formatDateTime(submission.reviewedAt)}</small>}
                            </div>
                        )}

                        {isAdmin && ['Submitted', 'Resubmitted'].includes(submission.status) && (
                            <div className="submission-review">
                                <label>
                                    Review feedback
                                    <textarea
                                        rows="2"
                                        value={feedback[submission._id] || ''}
                                        onChange={event => setFeedback(prev => ({ ...prev, [submission._id]: event.target.value }))}
                                        placeholder="Required when requesting changes or rejecting..."
                                    />
                                </label>
                                <div className="submission-review-actions">
                                    <button type="button" className="approve" disabled={reviewingId === submission._id} onClick={() => reviewSubmission(submission._id, 'Approved')}>
                                        <CheckCircle2 size={15} /> Approve
                                    </button>
                                    <button type="button" className="changes" disabled={reviewingId === submission._id} onClick={() => reviewSubmission(submission._id, 'Changes Requested')}>
                                        <RotateCcw size={15} /> Request Changes
                                    </button>
                                    <button type="button" className="reject" disabled={reviewingId === submission._id} onClick={() => reviewSubmission(submission._id, 'Rejected')}>
                                        <XCircle size={15} /> Reject
                                    </button>
                                </div>
                            </div>
                        )}
                    </article>
                ))}
            </div>
        </section>
    )
}

export default TaskSubmissions