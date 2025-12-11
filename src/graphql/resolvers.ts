import { ObjectId } from "mongodb";
import { getDB } from "../db/mongo"
import { IResolvers } from "@graphql-tools/utils";
import { User } from "../types/User";
import { Project } from "../types/Project"; 
import { Task } from "../types/Task"; 
import { signToken } from "../auth";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";


const nameCollection = " users ";
const COLLECTION_USERS = " usersCollections";

export const resolvers: IResolvers = {
  Query: {
    me: async (_, __, {user}) => {
      if(!user) return null;
      return {
        _id: user._id.toString(),
        email: user.email,
      }
    }, 

    myProjects: async (_, __, {user}) => {
      if(!user) return null; 

      const db =  getDB();

      return db.collection("projects").find({  $or: [ { owner: new ObjectId(user._id) }, { members: new ObjectId(user._id) }]}).toArray();
    },

    projectDetails: async (_, { projectId }) => {
      const db =  getDB();
      const project = await db.collection("projects").findOne({_id: new ObjectId(projectId)});

      return project; 
    },

    users: async () => {
      const db =  getDB();
      return db.collection("users").find().toArray();
    },
  },

  Project: {
    tasks: async (project: any) => {
      const db =  getDB();
      return db.collection("tasks").find({
        projectId: new ObjectId(project._id)
      }).toArray();
    },

    owner: async (project: any) => {
      const db =  getDB();
      return db.collection("users").findOne({
        _id: new ObjectId(project.owner)
      });
    },

    members: async (project: any) => {
      const db =  getDB();
      return db.collection("users").find({
        _id: { $in: project.members?.map((id: any) => new ObjectId(id)) || [] }
      }).toArray();
    }
  },

  Task: {
    projectId: async (task: any) => {
      const db = await getDB();
      return db.collection("projects").findOne({
        _id: new ObjectId(task.projectId)
      });
    },

    assignedTo: async (task: any) => {
      if (!task.assignedTo) return null;

      const db = await getDB();
      return db.collection("users").findOne({
        _id: new ObjectId(task.assignedTo)
      });
    }
  },

  Mutation: {
    register: async (_: any, { input }: any) => {
      const db = getDB();

      const existing = await db.collection("users").findOne({
        email: input.email
      });
      if (existing) return null;

      const hashed = await bcrypt.hash(input.password, 10);

      const user = {
        username: input.username,
        email: input.email,
        password: hashed,
        createdAt: input.createdAt
      };

      const result = await db.collection("users").insertOne(user);

      const token = jwt.sign(
        { _id: result.insertedId, email: user.email },
        process.env.SECRET!,
        { expiresIn: "1h" }
      );

      return {
        token,
        user: { _id: result.insertedId, ...user }
      };
    },

    login: async (_: any, { input }: any) => {
      const db = await getDB();

      const user = await db.collection("users").findOne({
        email: input.email
      });
      if (!user) return null;

      const valid = await bcrypt.compare(input.password, user.password);
      if (!valid) return null;

      const token = jwt.sign(
        { _id: user._id, email: user.email },
        process.env.SECRET!,
        { expiresIn: "1h" }
      );

      return { token, user };
    },

    createProject: async (_, { input }, {user}) => {
      if (!user) return null;

      const db = await getDB();

      const project = {
        name: input.name,
        description: input.description,
        startDate: input.startDate,
        endDate: input.endDate,
        TaskLibrary: [],
        owner: new ObjectId(user._id),
        members: [],
      };

      const result = await db.collection("projects").insertOne(project);

      return { _id: result.insertedId, ...project };
    },

    updateProject: async (_: any, { id, input }: any, context: any) => {
      if (!context.user) return null;

      const db =  getDB();
      const project = await db.collection("projects").findOne({
        _id: new ObjectId(id)
      });

      if (!project) return null;
      if (String(project.owner) !== context.user._id)
        throw new Error("Solo el owner puede editar el proyecto");

      await db.collection("projects").updateOne(
        { _id: new ObjectId(id) },
        { $set: input }
      );

      return db.collection("projects").findOne({
        _id: new ObjectId(id)
      });
    },

    addMember: async (_, { projectId, userId }: any, { user} ) => {
      if (!user) throw new Error("No autorizado");

      const db =  getDB();
      const project = await db.collection("projects").findOne({
        _id: new ObjectId(projectId)
      });

      if (!project) return null;
      if (String(project.owner) !== user._id) return null;

      await db.collection("projects").updateOne(
        { _id: new ObjectId(projectId) },
        { $push:{members:userId}} 
      );

      return db.collection("projects").findOne({
        _id: new ObjectId(projectId)
      });
    },

    createTask: async (_, { projectId, input }, { user }) => {
      if (!user) return null;

      const db =  getDB();
      const project = await db.collection("projects").findOne({
        _id: new ObjectId(projectId)
      });

      if (!project) return null;

      const isMember =
        String(project.owner) === user._id ||
        project.members.some((m: any) => String(m) === user._id);

      if (!isMember) return null;

      const task = {
        projectId: new ObjectId(projectId),
        title: input.title,
        priority: input.priority,
        dueDate: input.dueDate || null,
        assignedTo: input.assignedTo ? new ObjectId(input.assignedTo) : null,
        status: "PENDING"
      };

      const result = await db.collection("tasks").insertOne(task);

      const idtarea= new ObjectId(result.insertedId)

      await db.collection("tasks").updateOne({_id:new ObjectId(projectId)},{
          $addToSet: { taskLibrary:  result.insertedId.toString()}
      })

      return db.collection("tasks").findOne({_id: new ObjectId(projectId)});
    },

    updateTaskStatus: async (_, { taskId, status }, { user }) => {
      if (!user) return null;

      const db =  getDB();
      const task = await db.collection("tasks").findOne({
        _id: new ObjectId(taskId)
      });

      if (!task) return null;

      const project = await db.collection("projects").findOne({
        _id: new ObjectId(task.projectId)
      });

      const isMember =
        String(task.owner) === user._id ||
        task.members.some((m: any) => String(m) === user._id);

      if (!isMember) return null;

      await db.collection("tasks").updateOne(
        { _id: new ObjectId(taskId) },
        { $set: { status } }
      );

      return db.collection("tasks").findOne({
        _id: new ObjectId(taskId)
      });
    },

    deleteProject: async (_, { id }, { user }) => {
      if (!user) return null;

      const db =  getDB();
      const project = await db.collection("projects").findOne({
        _id: new ObjectId(id)
      });

      if (!project) return null;
      if (String(project.owner) !== user._id) return null;

      await db.collection("projects").deleteOne({
        _id: new ObjectId(id)
      });

      await db.collection("tasks").deleteMany({
        projectId: new ObjectId(id)
      });

      return "Se ha eliminado el proyecto y sus tareas correspondientes";
    }
  }
};
