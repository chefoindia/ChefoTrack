import { Schema, model } from "mongoose";

const { ObjectId } = Schema.Types;

/* ChefoTrack Documentation Centre (track.chefo.in/docs).

   The articles themselves ship as Markdown files with the portal
   (apps/owner-portal/content/docs), so the public site never waits on this
   server. What lives here is what ChefoTech admins change from the docs
   editor: an article edited or written in the editor (it replaces the file
   with the same `docId` once published), every saved version, reader
   feedback, what people searched for, and the media library.

   Nothing here belongs to a company. No customer or employee data is ever
   written to these collections. */

const articleFields = {
  title: { type: String, required: true, maxlength: 200 },
  slug: { type: String, required: true, maxlength: 160 },
  category: { type: String, required: true, maxlength: 60 },
  order: { type: Number, default: 100 },
  description: { type: String, default: "", maxlength: 400 },
  audience: { type: [String], default: [] },
  module: { type: String, default: "" },
  permissions: { type: [String], default: [] },
  /** Product status of the feature the article describes. */
  featureStatus: { type: String, enum: ["available", "in_development", "planned"], default: "available" },
  keywords: { type: [String], default: [] },
  related: { type: [String], default: [] },
  body: { type: String, default: "", maxlength: 200_000 },
};

const docArticleSchema = new Schema(
  {
    /** Stable id shared with the Markdown file of the same article (front matter `id`). */
    docId: { type: String, required: true, unique: true, maxlength: 120 },
    ...articleFields,
    /** draft = not public; published = public (from publishAt); archived = taken down. */
    status: { type: String, enum: ["draft", "published", "archived"], default: "draft", index: true },
    publishAt: { type: Date, default: null },
    version: { type: Number, default: 1 },
    /** Version that is public now; a newer draft can sit on top of it. */
    publishedVersion: { type: Number, default: null },
    published: { type: Schema.Types.Mixed, default: null },
    author: { type: String, default: "" },
    reviewer: { type: String, default: "" },
    /** Set only by "Mark reviewed": the date someone checked the content against the product. */
    reviewedAt: { type: Date, default: null },
    updatedBy: { type: String, default: "" },
  },
  { timestamps: true },
);
docArticleSchema.index({ slug: 1 });
export const DocArticle = model("DocArticle", docArticleSchema, "docs_articles");

const docVersionSchema = new Schema(
  {
    docId: { type: String, required: true, index: true },
    version: { type: Number, required: true },
    ...articleFields,
    note: { type: String, default: "", maxlength: 300 },
    by: { type: String, default: "" },
    byId: { type: ObjectId, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
docVersionSchema.index({ docId: 1, version: -1 }, { unique: true });
export const DocVersion = model("DocVersion", docVersionSchema, "docs_versions");

const docFeedbackSchema = new Schema(
  {
    docId: { type: String, required: true, maxlength: 120, index: true },
    helpful: { type: Boolean, required: true },
    comment: { type: String, default: "", maxlength: 1000 },
    path: { type: String, default: "", maxlength: 200 },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
export const DocFeedback = model("DocFeedback", docFeedbackSchema, "docs_feedback");

const docSearchSchema = new Schema(
  {
    q: { type: String, required: true, maxlength: 120 },
    results: { type: Number, default: 0 },
    /** Article opened from the results, if any. */
    picked: { type: String, default: "" },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
docSearchSchema.index({ createdAt: -1 });
export const DocSearch = model("DocSearch", docSearchSchema, "docs_searches");

const docMediaSchema = new Schema(
  {
    kind: { type: String, enum: ["image", "video"], required: true },
    url: { type: String, required: true },
    title: { type: String, default: "", maxlength: 200 },
    /** Alt text for images; what the picture shows, for screen readers and search. */
    alt: { type: String, default: "", maxlength: 300 },
    captionsUrl: { type: String, default: "" },
    transcript: { type: String, default: "", maxlength: 20_000 },
    duration: { type: String, default: "" },
    module: { type: String, default: "" },
    replacedBy: { type: ObjectId, default: null },
    by: { type: String, default: "" },
  },
  { timestamps: true },
);
export const DocMedia = model("DocMedia", docMediaSchema, "docs_media");
