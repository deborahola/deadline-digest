export interface Task {
    id: number
    title?: string //
    completed?: boolean //
    type?: string
    dueDate?: string //
    note: string
    startTime?: string
    endTime?: string
}

export interface Course {
    id: number
    title: string
    code: string
    tasks: Task[]
}
