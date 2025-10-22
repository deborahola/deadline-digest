import { Course } from "./types"

const courses: Course[] = [  // mock data
  {
    id: 1,
    title: "Introduction to Computing",
    code: "CS 1301",
    tasks: [
      {
        id: 101,
        title: "Quiz on Fundamentals",
        type: "Quiz",
        dueDate: "2025-04-09",
        note: "Covers variables, operators, and basic syntax",
      },
      {
        id: 102,
        title: "Programming Assignment #3",
        type: "Assignment",
        dueDate: "2025-04-14",
        note: "",
      },
      {
        id: 103,
        title: "Exam - Conditionals & Iteration",
        type: "Exam",
        dueDate: "2025-04-22",
        note: "Practice with if/else statements, logical operators, and for/while loops",
      },
      {
        id: 104,
        title: "Homework - Strings & Lists",
        type: "Assignment",
        dueDate: "2025-05-06",
        note: "String manipulation and list operations in Python",
      },
      {
          id: 106,
          title: "File I/O",
          type: "Assignment",
          dueDate: "2025-05-13",
          note: "",
      },
    ],
  },
  {
    id: 2,
    title: "Differential Calculus",
    code: "MATH 1551",
    tasks: [
      {
        id: 201,
        title: "Derivatives Problem Set",
        type: "Assignment",
        dueDate: "2025-04-16",
        note: "",
      },
      {
        id: 202,
        title: "Final Exam",
        type: "Exam",
        dueDate: "2025-05-09",
        note: "",
      },
    ],
  },
  {
    id: 3,
    title: "Introduction to Psychology",
    code: "PSYC 1101",
    tasks: [
      {
        id: 301,
        title: "Research Paper",
        type: "Assignment",
        dueDate: "2025-04-21",
        note: "",
      },
      {
        id: 302,
        title: "Group Presentation",
        type: "Assignment",
        dueDate: "2025-04-25",
        note: "Focus on non-verbal communication",
      },
      {
        id: 303,
        title: "Midterm Exam",
        type: "Exam",
        dueDate: "2025-05-05",
        note: "",
      },
    ],
  },
]

export default courses
