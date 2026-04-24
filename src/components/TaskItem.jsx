import { useState } from 'react'
import PropTypes from 'prop-types';

function TaskItem({ task, onToggle, onDelete, isExiting }) {
    const [isHovered, setIsHovered] = useState(false)

    const formatDate = (dateString) => {
        if (!dateString) return ''
        const date = new Date(dateString)
        return date.toLocaleString('en-US', {
            month: 'short',
            day: 'numeric',
            hour: 'numeric',
            minute: '2-digit'
        })
    }

    const getCategoryStyles = (cat) => {
        switch (cat) {
            case 'Work': return { color: '#818cf8', bg: 'rgba(129, 140, 248, 0.15)' };
            case 'Personal': return { color: '#34d399', bg: 'rgba(52, 211, 153, 0.15)' };
            case 'Study': return { color: '#f472b6', bg: 'rgba(244, 114, 182, 0.15)' };
            case 'Health': return { color: '#fb923c', bg: 'rgba(251, 146, 60, 0.15)' };
            case 'Finance': return { color: '#fbbf24', bg: 'rgba(251, 191, 36, 0.15)' };
            default: return { color: '#94a3b8', bg: 'rgba(148, 163, 184, 0.15)' };
        }
    }

    const catStyles = getCategoryStyles(task.category);

    return (
        <div
            className={`glass-card animate-fade-in ${isExiting ? 'exit' : ''}`}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.75rem',
                padding: '1.25rem',
                borderRadius: 'var(--radius-md)',
                opacity: isExiting ? 0 : (task.completed ? 0.6 : 1),
                transform: isExiting ? 'translateX(20px)' : 'none',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                cursor: 'pointer',
                borderLeft: `4px solid ${catStyles.color}`
            }}
            onClick={() => onToggle(task.id)}
        >
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', width: '100%' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem', flex: 1 }}>
                    <div 
                        onClick={(e) => { e.stopPropagation(); onToggle(task.id); }}
                        style={{
                            width: '24px',
                            height: '24px',
                            borderRadius: '6px',
                            border: `2px solid ${task.completed ? 'var(--primary)' : 'var(--border-bright)'}`,
                            background: task.completed ? 'var(--primary)' : 'transparent',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            transition: 'var(--tr-fast)',
                            flexShrink: 0,
                            marginTop: '2px'
                        }}
                    >
                        {task.completed && (
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
                                <polyline points="20 6 9 17 4 12"></polyline>
                            </svg>
                        )}
                    </div>
                    
                    <div style={{ flex: 1 }}>
                        <span style={{ 
                            fontSize: '1.05rem', 
                            fontWeight: 600,
                            color: task.completed ? 'var(--text-muted)' : 'var(--text-main)',
                            textDecoration: task.completed ? 'line-through' : 'none',
                            transition: 'var(--tr-fast)',
                            display: 'block',
                            marginBottom: '0.25rem'
                        }}>
                            {task.text}
                        </span>
                        
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                            {task.category && (
                                <span style={{
                                    fontSize: '0.7rem',
                                    fontWeight: '700',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.05em',
                                    padding: '0.25rem 0.6rem',
                                    borderRadius: 'var(--radius-full)',
                                    color: catStyles.color,
                                    background: catStyles.bg
                                }}>
                                    {task.category}
                                </span>
                            )}
                            
                            {task.due_date && (
                                <span style={{ 
                                    fontSize: '0.75rem', 
                                    color: 'var(--text-muted)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.25rem'
                                }}>
                                    📅 {formatDate(task.due_date)}
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                <button
                    onClick={(e) => {
                        e.stopPropagation()
                        onDelete(task.id)
                    }}
                    className="btn btn-ghost"
                    style={{
                        opacity: isHovered ? 1 : 0,
                        padding: '0.5rem',
                        borderRadius: 'var(--radius-sm)',
                        color: 'var(--error)',
                        transition: 'var(--tr-fast)'
                    }}
                >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="3 6 5 6 21 6"></polyline>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                    </svg>
                </button>
            </div>

            {task.notes && (
                <div style={{ 
                    fontSize: '0.875rem', 
                    color: 'var(--text-muted)', 
                    paddingLeft: '2.5rem',
                    borderTop: '1px solid var(--border)',
                    paddingTop: '0.75rem',
                    marginTop: '0.25rem'
                }}>
                    {task.notes}
                </div>
            )}
        </div>
    )
}

TaskItem.propTypes = {
    task: PropTypes.object.isRequired,
    onToggle: PropTypes.func.isRequired,
    onDelete: PropTypes.func.isRequired,
    isExiting: PropTypes.bool
};

export default TaskItem
