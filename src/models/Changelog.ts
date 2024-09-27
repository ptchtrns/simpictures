/*
    Changelog's interface and model
*/

import mongoose from 'mongoose'

export interface Changelog extends mongoose.Document  {
    title: string;
    date: Date;
    content: string;
}

const changelogSchema = new mongoose.Schema<Changelog>({
    title: {
        type: String,
        required: true,
    },
    date:{
      type: Date,
      required: true,
      default: Date.now,
    },
    content: {
        type: String,
        required: true,
    }
});

export const ChangelogModel = mongoose.models.Changelog || mongoose.model<Changelog>('Changelog', changelogSchema);