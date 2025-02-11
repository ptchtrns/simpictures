/*
    Changelog's interface and model
*/

import mongoose, { ObjectId } from "mongoose";

export interface Blog extends mongoose.Document {
  _id: ObjectId;
  title: string;
  date: Date;
  content: string;
  author: string;
  description: string;
  image_license: string;
}

const blogSchema = new mongoose.Schema<Blog>(
  {
    title: {
      type: String,
      required: true,
    },
    date: {
      type: Date,
      required: true,
      default: Date.now,
    },
    content: {
      type: String,
      required: true,
    },
    author: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      required: true,
    },
    image_license: {
      type: String,
      required: true,
    },
  },
  { collection: "blog" },
);

export const BlogModel =
  mongoose.models.Blog || mongoose.model<Blog>("Blog", blogSchema);
