import { useEffect, useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"

type Props = {
  isOpen: boolean
  onClose: () => void
  initialTitle: string
  initialCode: string
  onSave: (patch: { title: string; code: string }) => void
}

const EditCourseDialog: React.FC<Props> = ({ isOpen, onClose, initialTitle, initialCode, onSave }) => {
  const [title, setTitle] = useState(initialTitle)
  const [code, setCode] = useState(initialCode)

  useEffect(() => {
    if (isOpen) {
      setTitle(initialTitle)
      setCode(initialCode)
    }
  }, [isOpen, initialTitle, initialCode])

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle>Edit Course</DialogTitle>
          <DialogDescription>Update the course name and code. This will reflect across the dashboard and calendar exports.</DialogDescription>
        </DialogHeader>

        <div className="grid gap-3">
          <div className="grid gap-1.5">
            <Label htmlFor="courseTitle">Name</Label>
            <Input id="courseTitle" placeholder="e.g., Understanding the Universe" value={title} onChange={(e)=>setTitle(e.target.value)} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="courseCode">Code</Label>
            <Input id="courseCode" placeholder="e.g., ASTR 100" value={code} onChange={(e)=>setCode(e.target.value)} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => { onSave({ title: title.trim(), code: code.trim() }); onClose(); }} disabled={!title.trim() || !code.trim()}>
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default EditCourseDialog
