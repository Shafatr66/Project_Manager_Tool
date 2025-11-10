import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { getBoards, getLists, createList, getTasks, createTask, updateTask, addComment, getComments, getUser } from '../api.js'
import { getSocket, joinProjectRoom } from '../socket.js'
import { DragDropContext, Droppable, Draggable } from 'react-beautiful-dnd'

export default function ProjectBoard() {
  const { projectId } = useParams()
  const [boards, setBoards] = useState([])
  const [lists, setLists] = useState([])
  const [tasksByList, setTasksByList] = useState({})
  const [newListName, setNewListName] = useState('')
  const [newTaskTitle, setNewTaskTitle] = useState('')
  const [activeListId, setActiveListId] = useState('')
  const [selectedTask, setSelectedTask] = useState(null)
  const [filterAssigned, setFilterAssigned] = useState('all')
  const [filterStatus, setFilterStatus] = useState('all')
  const user = useMemo(()=>getUser(),[])

  useEffect(() => {
    async function init() {
      const bs = await getBoards(projectId)
      setBoards(bs)
      if (bs.length) {
        const boardId = bs[0].id
        const ls = await getLists(boardId)
        setLists(ls)
        for (const l of ls) {
          const ts = await getTasks(l.id)
          setTasksByList(prev => ({ ...prev, [l.id]: ts }))
        }
        setActiveListId(ls[0]?.id || '')
      }
      joinProjectRoom(projectId)
    }
    init()
    const s = getSocket()
    s.on('task:created', (task) => {
      setTasksByList(prev => ({ ...prev, [task.list_id]: [...(prev[task.list_id]||[]), task] }))
    })
    s.on('task:updated', (task) => {
      setTasksByList(prev => {
        // remove from all lists then add to current list
        const copy = { ...prev }
        Object.keys(copy).forEach(lid => {
          copy[lid] = copy[lid].filter(t => t.id !== task.id)
        })
        copy[task.list_id] = [...(copy[task.list_id]||[]), task]
        return copy
      })
    })
    
    // Cleanup socket listeners on unmount
    return () => {
      s.off('task:created');
      s.off('task:updated');
      s.off('comment:created');
    }
    s.on('comment:created', (comment) => {
      // Optimistically ignore for now; task modal refresh will fetch
    })
    return () => {
      s.off('task:created'); s.off('task:updated'); s.off('comment:created')
    }
  }, [projectId])

  async function onCreateList(e) {
    e.preventDefault()
    if (!boards.length || !newListName) return
    const list = await createList(boards[0].id, newListName)
    setLists(prev=>[...prev, list])
    setNewListName('')
  }

  async function onCreateTask(e) {
    e.preventDefault()
    if (!activeListId || !newTaskTitle) return
    const task = await createTask(activeListId, { title: newTaskTitle })
    setNewTaskTitle('')
    // tasks will update via socket
  }

  async function assignToMe(task) {
    const upd = await updateTask(task.id, { assigned_to: user.id })
    setSelectedTask(upd)
  }

  async function moveTask(task, targetListId) {
    const upd = await updateTask(task.id, { list_id: targetListId })
    setSelectedTask(upd)
  }

  async function openTask(task) {
    const comments = await getComments(task.id)
    setSelectedTask({ ...task, comments })
  }

  async function addTaskComment(taskId, text) {
    const c = await addComment(taskId, text)
    setSelectedTask(prev => prev ? { ...prev, comments: [...prev.comments, c] } : prev)
  }

  // Handle drag end event
  const handleDragEnd = async (result) => {
    const { destination, source, draggableId } = result;
    
    // If dropped outside a droppable area or in the same position
    if (!destination) {
      return;
    }
    
    // If dropped in the same position
    if (
      destination.droppableId === source.droppableId &&
      destination.index === source.index
    ) {
      return;
    }
    
    // Get the task that was moved
    const task = tasksByList[source.droppableId].find(t => t.id === draggableId);
    
    // Update the task in the backend
    await updateTask(task.id, { list_id: destination.droppableId });
    
    // Optimistically update the UI
    setTasksByList(prev => {
      const newTasksByList = {...prev};
      
      // Remove from source list
      newTasksByList[source.droppableId] = prev[source.droppableId].filter(
        t => t.id !== draggableId
      );
      
      // Add to destination list
      const updatedTask = {...task, list_id: destination.droppableId};
      newTasksByList[destination.droppableId] = [
        ...prev[destination.droppableId],
        updatedTask
      ];
      
      return newTasksByList;
    });
  };

  return (
    <div className="board">
      <header className="board-header">
        <h2>Project Board</h2>
        <form onSubmit={onCreateList} className="list-form">
          <input value={newListName} onChange={(e)=>setNewListName(e.target.value)} placeholder="New list name" />
          <button type="submit">Add List</button>
        </form>
        <form onSubmit={onCreateTask} className="task-form">
          <select value={activeListId} onChange={(e)=>setActiveListId(e.target.value)}>
            {lists.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
          <input value={newTaskTitle} onChange={(e)=>setNewTaskTitle(e.target.value)} placeholder="Task title" />
          <button type="submit">Add Task</button>
        </form>
        <div className="filters">
          <label>
            Assigned:
            <select value={filterAssigned} onChange={(e)=>setFilterAssigned(e.target.value)}>
              <option value="all">All</option>
              <option value="mine">Mine</option>
            </select>
          </label>
          <label>
            Status:
            <select value={filterStatus} onChange={(e)=>setFilterStatus(e.target.value)}>
              <option value="all">All</option>
              <option value="todo">Todo</option>
              <option value="in_progress">In Progress</option>
              <option value="done">Done</option>
            </select>
          </label>
        </div>
      </header>

      <DragDropContext onDragEnd={handleDragEnd}>
        <div className="lists">
          {lists.map(l => (
            <div key={l.id} className="list-column">
              <h3>{l.name}</h3>
              <Droppable droppableId={l.id}>
                {(provided) => (
                  <div 
                    className="tasks"
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                  >
                     {(tasksByList[l.id]||[])
                       .filter(t => filterAssigned === 'all' || (filterAssigned === 'mine' && t.assigned_to === user?.id))
                       .filter(t => filterStatus === 'all' || t.status === filterStatus)
                       .map((t, index) => (
                       <Draggable key={t.id} draggableId={t.id} index={index}>
                         {(provided) => (
                           <div 
                             ref={provided.innerRef}
                             {...provided.draggableProps}
                             {...provided.dragHandleProps}
                             className="task-card" 
                             onClick={()=>openTask(t)}
                           >
                             <div className="title">{t.title}</div>
                             <div className="meta">
                               <span>{t.status}</span>
                               <span>{t.assigned_to ? 'Assigned' : 'Unassigned'}</span>
                             </div>
                            <div className="actions">
                              <button onClick={(e)=>{e.stopPropagation(); assignToMe(t)}}>Assign to me</button>
                              <select onChange={(e)=>{e.stopPropagation(); moveTask(t, e.target.value)}} defaultValue="">
                                <option value="" disabled>Move to…</option>
                                {lists.filter(x=>x.id!==l.id).map(x => <option key={x.id} value={x.id}>{x.name}</option>)}
                              </select>
                            </div>
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            </div>
          ))}
        </div>
      </DragDropContext>

      {selectedTask && (
        <TaskModal task={selectedTask} onClose={()=>setSelectedTask(null)} onAddComment={addTaskComment} />
      )}
    </div>
  )
}

function TaskModal({ task, onClose, onAddComment }) {
  const [text, setText] = useState('')
  const [status, setStatus] = useState(task.status || 'todo')
  const [dueDate, setDueDate] = useState(task.due_date || '')
  async function saveMeta() {
    const updated = await updateTask(task.id, { status, due_date: dueDate })
    // Update selected task UI optimistically
    Object.assign(task, updated)
  }
  return (
    <div className="modal">
      <div className="modal-inner">
        <h3>{task.title}</h3>
        <p>{task.description}</p>
        <div className="meta-edit">
          <label>
            Status:
            <select value={status} onChange={(e)=>setStatus(e.target.value)}>
              <option value="todo">Todo</option>
              <option value="in_progress">In Progress</option>
              <option value="done">Done</option>
            </select>
          </label>
          <label>
            Due Date:
            <input type="date" value={dueDate || ''} onChange={(e)=>setDueDate(e.target.value)} />
          </label>
          <button onClick={saveMeta}>Save</button>
        </div>
        <div className="comments">
          <h4>Comments</h4>
          <ul>
            {(task.comments||[]).map(c => (
              <li key={c.id}><b>{c.author_name||c.user_id}:</b> {c.content}</li>
            ))}
          </ul>
          <form onSubmit={(e)=>{e.preventDefault(); if(text){ onAddComment(task.id, text); setText('') }}}>
            <input value={text} onChange={(e)=>setText(e.target.value)} placeholder="Add a comment" />
            <button type="submit">Send</button>
          </form>
        </div>
        <button onClick={onClose}>Close</button>
      </div>
    </div>
  )
}