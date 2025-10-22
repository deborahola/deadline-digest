import { useState } from "react"
import { ChevronDown, Filter, Plus, Search, Upload } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import CourseRow from "./CourseRow"
import UploadSyllabus from "./UploadSyllabus"
import initialCourses from "@/courses"
import { Course } from "@/types"

const Dashboard: React.FC = () => {
  const [courses, setCourses] = useState<Course[]>(initialCourses)
  const [showUpload, setShowUpload] = useState(false)

  const handleSyllabusProcessed = (data: any) => {
    const newCourse: Course = {
      id: Date.now(),
      title: data.course?.title || data.class_name || "Untitled Course",
      code: data.course?.code || data.class_name || "COURSE",
      tasks: (data.tasks || data.events || data.assignments || []).map((a: any, i: number) => ({
        id: a.id ?? i,
        title: a.title ?? "Untitled Task",
        type: a.type ?? "Assignment",
        dueDate: a.dueDate ?? a.date ?? "",
        note: a.note,  // note: a.note || "Extracted from syllabus",
      })),
    }
    setCourses((prev) => [newCourse, ...prev])
    setShowUpload(false)
  }

  const handleUpdateCourse = (courseId: number, patch: Partial<Pick<Course, "title"|"code">>) => {
    setCourses(prev =>
      prev.map(c => c.id === courseId ? { ...c, ...patch } : c)
    )
  }

  return (
    <div className="flex flex-col min-h-screen">
      <header className="border-b bg-muted/40">
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-3 py-3">
            <span className="text-xl font-bold">Deadline Digest</span>

            <div className="order-3 w-full sm:order-none sm:flex-1">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Search courses and tasks..."
                  className="w-full bg-background shadow-none appearance-none pl-8"
                />
              </div>
            </div>

            <Button
              variant="outline"
              className="ml-auto rounded-full px-4"
              onClick={() => setShowUpload(true)}
            >
              <Upload className="h-4 w-4 mr-2" />
              <span className="hidden sm:inline">Upload Syllabus</span>
              <span className="sm:hidden">Upload</span>
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="rounded-full">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback>D</AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem>Profile</DropdownMenuItem>
                <DropdownMenuItem>Settings</DropdownMenuItem>
                <DropdownMenuItem>Logout</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
          {/* Upload Syllabus Modal */}
          {showUpload && (
            <div className="fixed inset-0 bg-black/50 z-50 p-4 flex items-center justify-center">
              <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                <UploadSyllabus onSyllabusProcessed={handleSyllabusProcessed} />
                <div className="p-4 border-t">
                  <Button variant="outline" onClick={() => setShowUpload(false)} className="w-full">
                    Close
                  </Button>
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between mb-6 gap-2 flex-wrap">
            <h1 className="text-2xl font-bold">Your Courses</h1>
            <div className="flex items-center gap-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="gap-1">
                    All Courses
                    <ChevronDown className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem>All Courses</DropdownMenuItem>
                  <DropdownMenuItem>Active Courses</DropdownMenuItem>
                  <DropdownMenuItem>Archived Courses</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <Button variant="outline" className="gap-1 hidden sm:flex">
                <Filter className="h-4 w-4" />
                Filter
              </Button>
              <Button onClick={() => setShowUpload(true)}> {/* TODO change: user should manually enter the course details; also add ability to delete course */}
                <Plus className="mr-2 h-4 w-4" />
                New Course
              </Button>
            </div>
          </div>

          <div className="mt-8 space-y-10">
            {courses.map((course) => (
              <CourseRow
                key={course.id}
                course={course}
                onUpdateCourse={handleUpdateCourse}
              />
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}

export default Dashboard
