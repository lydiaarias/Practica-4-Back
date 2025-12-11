import { ObjectId } from "mongodb"
import { User } from './User'
import { Project } from './Project'

export type Task = {
    _id: ObjectId,
    title: String,
    projectId: Project,
    assignedTo: User,
    status: TaskStatus,
    priority: TaskPriority,
    dueDate: Date, 
}

enum TaskPriority {
  LOW,
  MEDIUM,
  HIGH,
}

enum TaskStatus {
  PENDING,
  IN_PROGRESS,
  COMPLETED
}
