import { useState } from "react"
import { Task } from "@/types"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { MoreVertical, Trash2, CalendarPlus, Pencil } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { buildTaskICS, downloadICS } from "@/lib/ics"

type TaskCardProps = {
  task: Task
  onDelete: () => void
  courseCode?: string
  onEdit?: (patch: Partial<Task>) => void
}

const TaskCard: React.FC<TaskCardProps> = ({ task, onDelete, courseCode, onEdit }) => {
  const [note, setNote] = useState(task.note || "")
  const [isEditing, setIsEditing] = useState(false)

  const [editing, setEditing] = useState(false)
  const [editTitle, setEditTitle] = useState(task.title)
  const [editDate, setEditDate] = useState(task.dueDate)

  const getCardColor = (type?: string) => {
    const t = (type || "").toLowerCase()
    switch (t) {
      case "exam":
        return "border-l-4 border-l-red-500"
      case "assignment":
        return "border-l-4 border-l-blue-500"
      case "quiz":
        return "border-l-4 border-l-purple-500"
      default:
        return "border-l-4 border-l-gray-500"
    }
  }

  const handleDownloadICS = () => {
    const ics = buildTaskICS({
      title: task.title,
      dueDate: task.dueDate,
      startTime: task.startTime,
      endTime: task.endTime,
      note: note,
      course: courseCode,
    })
    downloadICS(`${(task.title || "task").replace(/\s+/g, "_")}.ics`, ics)
  }

  return (
    <Card className={`h-full ${getCardColor(task.type)}`}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <Checkbox id={`task-${task.id}`} className="mt-1 shrink-0" />
          <div className="flex-1 min-w-0">
            <h3 className="font-medium text-base line-clamp-2">{task.title}</h3>

            {isEditing ? (
              <div className="mt-2">
                <textarea
                  className="w-full text-sm p-2 border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Add your notes here..."
                  rows={2}
                  autoFocus
                  onBlur={() => setIsEditing(false)}
                />
              </div>
            ) : (
              <div
                className="text-sm mt-2 p-2 bg-muted/30 rounded-md min-h-[40px] cursor-text"
                onClick={() => setIsEditing(true)}
              >
                {note ? note : <span className="text-muted-foreground italic">Click to add notes...</span>}
              </div>
            )}

            <div className="text-xs text-blue-600 mt-3">Due: {task.dueDate}</div>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem className="text-destructive" onClick={onDelete}>
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => { setEditTitle(task.title); setEditDate(task.dueDate); setEditing(true); }}>
                <Pencil className="h-4 w-4 mr-2" />
                Edit
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        {editing && (
          <div className="mt-2 space-y-2 pt-5">
            <input className="w-full border rounded p-2 text-sm" value={editTitle} onChange={e=>setEditTitle(e.target.value)} />
            <input type="date" className="w-full border rounded p-2 text-sm"
                  value={new Date(editDate || new Date()).toISOString().slice(0,10)}
                  onChange={e=>setEditDate(e.target.value)} />
            <div className="flex gap-2">
              <Button size="sm" onClick={()=>{ onEdit?.({ title: editTitle, dueDate: editDate }); setEditing(false); }}>Save</Button>
              <Button size="sm" variant="outline" onClick={()=>setEditing(false)}>Cancel</Button>
            </div>
          </div>
        )}
      </CardContent>

      <CardFooter className="p-4 pt-0">
        <Button variant="outline" size="sm" className="h-8 w-full" onClick={handleDownloadICS}>
          <CalendarPlus className="h-4 w-4 mr-1" />
          Calendar
        </Button>
      </CardFooter>
    </Card>
  )
}

export default TaskCard
