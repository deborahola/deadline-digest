import React, { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Upload, FileText, CheckCircle2, AlertCircle } from "lucide-react"

const raw = import.meta.env.VITE_API_URL
export const API = raw.replace(/\/$/, "")

interface UploadSyllabusProps {
  onSyllabusProcessed: (data: any) => void
}

const UploadSyllabus: React.FC<UploadSyllabusProps> = ({ onSyllabusProcessed }) => {
  const [isUploading, setIsUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState<string>("")
  const [result, setResult] = useState<any>(null)

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.includes("pdf")) {
      setError("Please upload a PDF file")
      return
    }

    setIsUploading(true)
    setProgress(0)
    setError("")
    setResult(null)

    const formData = new FormData()
    formData.append("file", file)

    try {
      const progressInterval = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 90) {
            clearInterval(progressInterval)
            return 90
          }
          return prev + 10
        })
      }, 200)

      const res = await fetch(`${API}/api/upload-syllabus`, {
        method: "POST",
        body: formData,
        headers: { "Accept": "application/json" },
      })

      clearInterval(progressInterval)
      setProgress(100)

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data?.detail || data?.error || "Failed to process syllabus")
      }

      const normalized = {
        course: {
          title: data.class_name || "Untitled Course",
          code: data.class_code_num || "",
          term: data.term,
          year: data.year,
        },
        tasks: (data.events || []).map((e: any, i: number) => ({
          id: i,
          title: e.title,
          type: e.type,
          dueDate: e.date,
          startTime: e.start_time,
          endTime: e.end_time,
          note: ""
        })),
        events: data.events || [],
      }

      setResult(normalized)
      onSyllabusProcessed(normalized)
    } catch (e: any) {
      setError(e.message || "Error...")
    } finally {
      setIsUploading(false)
    }
  }

  

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Upload className="h-5 w-5" />
          Upload Syllabus PDF
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
          <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <input
            type="file"
            accept=".pdf"
            onChange={handleFileUpload}
            disabled={isUploading}
            className="hidden"
            id="syllabus-upload"
          />
          <label htmlFor="syllabus-upload">
            <Button asChild variant="outline" disabled={isUploading}>
              <span>{isUploading ? "Processing..." : "Choose PDF File"}</span>
            </Button>
          </label>
          <p className="text-sm text-gray-500 mt-2">
            Upload your course syllabus to automatically extract deadlines.
          </p>
        </div>

        {isUploading && (
          <div className="space-y-2">
            <Progress value={progress} className="w-full" />
            <p className="text-sm text-gray-600">
              Extracting deadlines... {progress}%
            </p>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 text-red-600 bg-red-50 p-3 rounded-lg">
            <AlertCircle className="h-4 w-4" />
            <span>{error}</span>
          </div>
        )}

        {result && (
          <div className="space-y-2 text-sm">
            <div className="flex items-center gap-2 text-green-700 bg-green-50 p-2 rounded">
              <CheckCircle2 className="h-4 w-4" />
              <span>Successfully extracted {result.tasks.length} deadlines!</span>
              {/* <span>Extracted {result.tasks.length} deadlines from {result.course.title}</span> */}
            </div>
            <div><strong>Course:</strong> {result.course.title}</div>
            <div><strong>Term:</strong> {result.course.term ?? ""} {result.course.year ?? ""}</div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export default UploadSyllabus
