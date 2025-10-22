import { useState } from "react"
import { Course, Task } from "@/types"
import TaskCard from "./TaskCard"
import AddTaskDialog from "./AddTaskDialog"
import EditCourseDialog from "./EditCourseDialog"
import { Plus, Pencil, CalendarArrowUp } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel"
import { buildCourseICS, downloadICS } from "@/lib/ics"

type CourseRowProps = {
  course: Course
  onUpdateCourse?: (courseId: number, patch: Partial<Pick<Course, "title"|"code">>) => void
}

const CourseRow: React.FC<CourseRowProps> = ({ course, onUpdateCourse }) => {
  const [tasks, setTasks] = useState(course.tasks)
  const [addTaskOpen, setAddTaskOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)

  const handleDeleteTask = (taskId: number) => {
    setTasks((prev) => prev.filter((t) => t.id !== taskId))
  }

  const handleAddTask = (courseId: number, newTask: any) => {
    const updated = [...tasks, newTask].sort(
      (a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
    )
    setTasks(updated)
  }

  const handleEditTask = (taskId: number, patch: Partial<Task>) => {
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, ...patch } : t)
                        .sort((a,b)=>new Date(a.dueDate || new Date()).getTime()-new Date(b.dueDate || new Date()).getTime()));
  };

  const exportCourseICS = () => {
    const ics = buildCourseICS(course.code, tasks)
    downloadICS(`${course.code.replace(/\s+/g, "_")}.ics`, ics)
  }

  return (
    <section className="mb-10">
      <div className="flex items-center justify-between mb-4">
        <div className="min-w-0">
          <h2 className="text-xl font-semibold truncate">{course.title}</h2>
          <p className="text-sm text-muted-foreground">{course.code}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
            <Pencil className="h-4 w-4 mr-1" />
            Edit Course
          </Button>
          <Button variant="outline" size="sm" onClick={() => setAddTaskOpen(true)}>
            <Plus className="h-4 w-4 mr-1" />
            Add Task
          </Button>
          <Button variant="outline" size="sm" onClick={exportCourseICS}>
            <CalendarArrowUp className="h-4 w-4 mr-1" />
            Add All to Calendar
          </Button>
        </div>

        <AddTaskDialog
          isOpen={addTaskOpen}
          onClose={() => setAddTaskOpen(false)}
          courseId={course.id}
          onAddTask={handleAddTask}
        />

        <EditCourseDialog
          isOpen={editOpen}
          onClose={() => setEditOpen(false)}
          initialTitle={course.title}
          initialCode={course.code}
          onSave={(patch: Partial<Pick<Course, "code" | "title">>) => onUpdateCourse?.(course.id, patch)}
        />
      </div>

      <div className="w-full">
        <Carousel
          className="w-full"
          opts={{ align: "start", slidesToScroll: 1 }}
        >
          <CarouselContent className="-ml-3 sm:-ml-4">
            {tasks.map((task: any) => (
              <CarouselItem
                key={task.id}
                className="
                  pl-3 sm:pl-4
                  basis-full
                  sm:basis-1/2
                  lg:basis-1/3
                  xl:basis-1/4
                  2xl:basis-1/5
                "
              >
                <TaskCard task={task} onDelete={() => handleDeleteTask(task.id)} onEdit={(patch)=>handleEditTask(task.id, patch)} courseCode={course.code} />
              </CarouselItem>
            ))}
          </CarouselContent>

          <CarouselPrevious className="left-2 sm:-left-3" />
          <CarouselNext className="right-2 sm:-right-3" />
        </Carousel>
      </div>
    </section>
  )
}

export default CourseRow
