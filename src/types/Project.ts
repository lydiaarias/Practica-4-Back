import { ObjectId } from "mongodb"
import { User } from "./User"
import { Task } from "./Task"

export type Project = {
  _id: ObjectId,
  name: String,
  description: String,
  startDate: Date,
  endDate: Date,
  owner: User,
  members: User[],
  tasks: Task []
  taskLibrary: String[]
}

