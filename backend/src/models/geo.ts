import { Schema, model } from "mongoose";

/* Results of paid map lookups, kept so the same thing is never bought twice:
   - kind "addr": the street address of a spot (~11 m grid);
   - kind "snap": a piece of a route snapped onto the roads.
   One collection for both on purpose: the Atlas cluster has a cluster-wide
   collection cap. Entries expire after 90 days. */
const geoCacheSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    kind: { type: String, enum: ["addr", "snap"], required: true },
    address: { type: String, default: null },
    /** [[lat, lng], …] */
    path: { type: Schema.Types.Mixed, default: undefined },
    createdAt: { type: Date, default: Date.now, expires: 90 * 86400 },
  },
  { versionKey: false },
);

export const GeoCache = model("GeoCache", geoCacheSchema, "geocache");
