import { useState, useEffect } from 'react'
import { api } from '../api'

function CalendarView({ user }) {
    const [groupedTasks, setGroupedTasks] = useState({})
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        if (user) {
            fetchTasks()
        }
    }, [user])

    const fetchTasks = async () => {
        try {
            const data = await api.getTasks(user.email)
            groupTasksByDate(data)
        } catch (error) {
            console.error("Failed to load tasks for calendar", error)
        } finally {
            setLoading(false)
        }
    }

    const groupTasksByDate = (taskList) => {
        const groups = {}
        taskList.forEach(task => {
            if (task.due_date) {
                const date = new Date(task.due_date).toLocaleDateString('en-US', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                })
                if (!groups[date]) groups[date] = []
                groups[date].push(task)
            }
        })
        setGroupedTasks(groups)
    }

    if (loading) return <div style={{ color: 'var(--text-muted)' }}>Loading schedule...</div>

    return (
        <div style={{ height: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '2rem' }}>
                <span style={{ fontSize: '1.5rem' }}>📅</span>
                <h2 style={{ fontSize: '1.5rem', fontWeight: '700' }}>Schedule Overview</h2>
            </div>
            
            {Object.keys(groupedTasks).length === 0 ? (
                <div style={{ textAlign: 'center', padding: '4rem 0', color: 'var(--text-muted)' }}>
                    <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🎉</div>
                    <p>No upcoming deadlines. Take a break!</p>
                </div>
            ) : (
                Object.entries(groupedTasks).sort((a, b) => new Date(a[0]) - new Date(b[0])).map(([date, taskList]) => (
                    <div key={date} style={{ marginBottom: '2.5rem' }}>
                        <div style={{ 
                            display: 'flex', 
                            alignItems: 'center', 
                            gap: '1rem', 
                            marginBottom: '1rem' 
                        }}>
                            <h4 style={{
                                fontSize: '1rem',
                                fontWeight: '700',
                                color: 'var(--primary)',
                                textTransform: 'uppercase',
                                letterSpacing: '0.05em'
                            }}>
                                {date}
                            </h4>
                            <div style={{ flex: 1, height: '1px', background: 'var(--border)' }}></div>
                        </div>
                        
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                            {taskList.map(task => (
                                <div key={task.id} style={{
                                    padding: '1rem',
                                    background: 'rgba(255,255,255,0.03)',
                                    borderRadius: 'var(--radius-md)',
                                    border: '1px solid var(--border)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    transition: 'var(--tr-fast)'
                                }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                        <div style={{ 
                                            width: '8px', 
                                            height: '8px', 
                                            borderRadius: '50%', 
                                            background: task.completed ? 'var(--success)' : 'var(--warning)' 
                                        }}></div>
                                        <span style={{ 
                                            fontWeight: '500',
                                            color: task.completed ? 'var(--text-muted)' : 'var(--text-main)',
                                            textDecoration: task.completed ? 'line-through' : 'none'
                                        }}>
                                            {task.text}
                                        </span>
                                    </div>
                                    <span style={{ 
                                        fontSize: '0.875rem', 
                                        color: 'var(--text-muted)',
                                        fontWeight: '600'
                                    }}>
                                        {new Date(task.due_date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                ))
            )}
        </div>
    )
}

export default CalendarView
