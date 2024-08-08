/*
    Log interface and model
*/

import mongoose from 'mongoose'

export interface Log extends mongoose.Document  {
    level: Number;
    time: Date;
    pid: Number;
    hostname: String;
    msg: String;
}

const logSchema = new mongoose.Schema<Log>({
    level: {
        type: Number,
        required: true,
    },
    time:{
      type: Date,
      required: true,
      default: Date.now,
    },
    pid: {
      type: Number,
      required: true,
    },
    hostname: {
        type: String,
        required: true,
    },
    msg: {
      type: String,
      required: true,
    }
});

export const LogModel = mongoose.models.Log || mongoose.model<Log>('Log', logSchema);