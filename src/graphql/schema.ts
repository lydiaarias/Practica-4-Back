import { gql } from "apollo-server";
import { User } from "../types/User";
import { Project } from "../types/Project";
import { Task } from "../types/Task"; 

export const typeDefs = gql`
  type Project {
    _id: ID!
    name: String!
    description: String!
    startDate: String!
    endDate: String!
    owner: User!
    members: [User]
    tasks: [Task]  
  }
  
  type Task {
      _id: ID!
      title: String!
      projectId: Project!
      assignedTo: User
      status: String!
      priority: String!
      dueDate: String!
  }

  type User {
    _id: ID!
    username: String!
    email: String!
    password: String! 
    createdAt: String!
  }

  type AuthPayload {
    token: String!
    user: User!
  }

  input RegisterInput {
    username: String!
    email: String!
    password: String!
  }

  input LoginInput {
    email: String!
    password: String!
  }

  input CreateProjectInput {
    name: String!
    description: String
    startDate: String!
    endDate: String!
  }

  input UpdateProjectInput {
    name: String
    description: String
  }

  input TaskInput {
    title: String!
    priority: String!
    dueDate: String
    assignedTo: ID
  }

  input UpdateProjectInput{
    name:String
    description:String
    startDate:String
    endDate:String
  }


  type Query {
    me: User
    myProjects: [Project!]!
    projectDetails(projectId: ID!): Project!
    users: [User!]!
  }

  type Mutation {
    register(input: RegisterInput!): AuthPayload!

    login(input: LoginInput!): AuthPayload!

    createProject(input: CreateProjectInput!): Project!

    updateProject(id: ID!, input: UpdateProjectInput!): Project!
    
    addMember(projectId: ID!, userId: ID!): Project!

    createTask(projectId: ID!, input: TaskInput!): Task!

    updateTaskStatus(taskId: ID!, status: String!): Task!

    deleteProject(id: ID!): String!
  }
`;



