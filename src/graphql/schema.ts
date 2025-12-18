import { gql } from "apollo-server";



export const typeDefs = gql`



  type Query {
    me: User!
    user: [User1!]!
    users(id: ID!): User1
  }

  type Mutation {

    register(name: String!, password: String!): String!
    login(name: String!, password: String!): String!

  }

`