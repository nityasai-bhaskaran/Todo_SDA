import { useState, useEffect } from 'react'
import TaskItem from './TaskItem'
import { api } from '../api'

function TodoList({ user }) {
    const [tasks, setTasks] = useState([])
    const [newTask, setNewTask] = useState('')
    const [category, setCategory] = useState('Work')
    const [notes, setNotes] = useState('')
    const [dueDate, setDueDate] = useState('')
    const [exitingIds, setExitingIds] = useState([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        if (user && user.email) {
            fetchTasks()
        }
    }, [user])

    const fetchTasks = async () => {
        try {
            const data = await api.getTasks(user.email)
            setTasks(data)
        } catch (error) {
            console.error("Failed to fetch tasks", error)
        } finally {
            setLoading(false)
        }
    }

    const addTask = async (e) => {
        e.preventDefault()
        if (!newTask.trim()) return

        const taskData = {
            user: user.email,
            text: newTask,
            category,
            notes,
            due_date: dueDate
        }

        try {
            const res = await api.addTask(taskData)
            const newTaskObj = {
                id: res.id,
                ...taskData,
                completed: false,
                created_at: new Date().toISOString()
            }
            setTasks(prev => [newTaskObj, ...prev])
            setNewTask('')
            setNotes('')
            setDueDate('')
        } catch (error) {
            console.error("Failed to add task", error)
        }
    }

    const toggleTask = async (id) => {
        const task = tasks.find(t => t.id === id)
        if (!task) return

        const updatedStatus = !task.completed
        setTasks(prev => prev.map(t => t.id === id ? { ...t, completed: updatedStatus } : t))

        try {
            await api.updateTask(id, { completed: updatedStatus })
        } catch (error) {
            console.error("Failed to update task", error)
            setTasks(prev => prev.map(t => t.id === id ? { ...t, completed: !updatedStatus } : t))
        }
    }

    const deleteTask = (id) => {
        setExitingIds(prev => [...prev, id])
        setTimeout(async () => {
            try {
                await api.deleteTask(id)
                setTasks(prev => prev.filter(t => t.id !== id))
            } catch (error) {
                console.error("Failed to delete task", error)
            } finally {
                setExitingIds(prev => prev.filter(eid => eid !== id))
            }
        }, 300)
    }

    if (loading) return (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '200px' }}>
            <div className="animate-fade-in" style={{ color: 'var(--text-muted)' }}>Synchronizing tasks...</div>
        </div>
    )

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            {/* Quick Add Section */}
            <div className="glass-card">
                <h3 style={{ marginBottom: '1.25rem', fontSize: '1.1rem', color: 'var(--text-main)' }}>Create New Task</h3>
                <form onSubmit={addTask} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                    <div className="input-group" style={{ marginBottom: 0 }}>
                        <input
                            type="text"
                            placeholder="What needs to be done?"
                            value={newTask}
                            onChange={(e) => setNewTask(e.target.value)}
                            required
                            className="input-field"
                            style={{ fontSize: '1.1rem', padding: '1rem' }}
                        />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                        <div className="input-group" style={{ marginBottom: 0 }}>
                            <label>Category</label>
                            <select
                                value={category}
                                onChange={e => setCategory(e.target.value)}
                                className="input-field"
                                style={{ height: '48px' }}
                            >
                                <option value="Work">💼 Work</option>
                                <option value="Personal">🏠 Personal</option>
                                <option value="Study">📚 Study</option>
                                <option value="Health">🧘 Health</option>
                                <option value="Finance">💰 Finance</option>
                            </select>
                        </div>
                        <div className="input-group" style={{ marginBottom: 0 }}>
                            <label>Due Date</label>
                            <input
                                type="datetime-local"
                                value={dueDate}
                                onChange={e => setDueDate(e.target.value)}
                                className="input-field"
                                style={{ height: '48px' }}
                            />
                        </div>
                    </div>

                    <div className="input-group" style={{ marginBottom: 0 }}>
                        <label>Additional Notes</label>
                        <textarea
                            placeholder="Add details about this task..."
                            value={notes}
                            onChange={e => setNotes(e.target.value)}
                            rows="2"
                            className="input-field"
                            style={{ resize: 'none' }}
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={!newTask.trim()}
                        className="btn btn-primary"
                        style={{ width: '100%', padding: '1rem' }}
                    >
                        Create Task
                    </button>
                </form>
            </div>

            {/* Task List Section */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: '700' }}>Active Tasks</h3>
                    <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>{tasks.length} total</span>
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {tasks.length === 0 ? (
                        <div className="glass-card" style={{ textAlign: 'center', padding: '3rem', borderStyle: 'dashed' }}>
                            <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>✨</div>
                            <p style={{ color: 'var(--text-muted)' }}>You're all caught up!</p>
                        </div>
                    ) : (
                        tasks.map(task => (
                            <TaskItem
                                key={task.id}
                                task={task}
                                onToggle={toggleTask}
                                onDelete={deleteTask}
                                isExiting={exitingIds.includes(task.id)}
                            />
                        ))
                    )}
                </div>
            </div>
        </div>
    )
}

export default TodoList
