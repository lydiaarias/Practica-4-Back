import { IResolvers } from "@graphql-tools/utils";
import { signToken } from "../auth";
import { getDB } from "../db/mongo";
import { ObjectId } from "mongodb";
import { sign } from "crypto";
import { createUser, ValidateUser } from "../collections/collection2";

export const resolvers: IResolvers = {

    Query: {
        
    }, 

    Mutation: {
        register: async (_, { name, password }) => {
            const userId = await createUser(name, password); 
            return signToken(userId); 
        }, 

        login: async (_, {name, password}) => {
            const user = await ValidateUser(name, password); 
            if(!user) throw new Error ("Credenciales no válidas"); 
            return signToken(user); 
        }
    }
}


