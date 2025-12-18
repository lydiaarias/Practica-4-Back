import { getDB } from "../db/mongo";
import bcrypt from "bcryptjs";
import { COLLECTION_USERS } from "../utils";
import { ObjectId } from "mongodb";

export const createUser= async (name:string,password:string) => {
    const db = getDB(); 

    const encriptar = await bcrypt.hash(password,10);

    const result = await db.collection(COLLECTION_USERS).insertOne({
        name,
        password: encriptar,
        players: []
    })

    return result.insertedId.toString()
}

export const ValidateUser = async (name:string,password:string) =>{
    const db = getDB(); 
    
    const user = await db.collection(COLLECTION_USERS).findOne({name});
    if(!user) return null;

    const passValida = await bcrypt.compare(password,user.password)
    if(!passValida) return null;

    return user._id.toString();
}
