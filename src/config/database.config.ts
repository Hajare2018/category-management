import { MongooseModuleOptions } from "@nestjs/mongoose";

export const mongooseConfig = (): MongooseModuleOptions => {
    return {
        uri: process.env.MONGODB_URI || '',
        connectionName: 'default',
        retryAttempts: 3,
        retryDelay: 1000,
    }
}

