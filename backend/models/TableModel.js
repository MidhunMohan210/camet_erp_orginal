import mongoose from "mongoose";

const tableSchema = new mongoose.Schema({
  primary_user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "PrimaryUser",
  },
  cmp_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Organization",
    required: true,
  },
  tableNumber: {
    type: String,
    trim: true,
  },
  description: {
    type: String,
    trim: true,
  },
  seats: {
    type: Number,
    default: 4,
    validate: {
      validator: (value) => value === undefined || (Number.isInteger(value) && value > 0 && value <= 12),
      message: "Seats must be a whole number between 1 and 12",
    },
  },
  occupancy: {
    status: { type: String, enum: ["available", "occupied"] },
    module: { type: String },
    reference_id: { type: mongoose.Schema.Types.ObjectId },
    occupiedSeats: {
      type: Number,
      default: 0,
      validate: {
        validator: (value) => Number.isInteger(value) && value >= 0,
        message: "Occupied seats must be a non-negative integer",
      },
    },
    occupiedAt: { type: Date },
  },
  status: { 
    type: String,
    trim: true,
  },

});

// Register before timestamp middleware: generic occupancy must not reset the
// legacy Hotel status clock. Master edits and legacy status writes still do.
const onlyOccupancy = (paths) => paths.length > 0 && paths.every(
  (path) => path === "occupancy" || path.startsWith("occupancy."),
);
tableSchema.pre(["updateOne", "updateMany", "findOneAndUpdate"], function () {
  const update = this.getUpdate();
  if (!update || Array.isArray(update)) return;
  const paths = Object.entries(update).flatMap(([key, value]) =>
    key.startsWith("$") ? Object.keys(value) : [key],
  );
  if (onlyOccupancy(paths)) this.setOptions({ timestamps: false });
});
tableSchema.pre("save", function (next, options) {
  if (!this.isNew && onlyOccupancy(this.modifiedPaths())) options.timestamps = false;
  next();
});
tableSchema.set("timestamps", true);

// **ADD THIS VIRTUAL FIELD - 24 HOUR AUTO AVAILABLE LOGIC**
tableSchema.virtual('effectiveStatus').get(function() {
  if (this.status !== 'occupied') return this.status;
  
  const hoursDiff = (Date.now() - this.updatedAt.getTime()) / (1000 * 60 * 60);
  return hoursDiff > 24 ? 'available' : this.status;
});

// **ADD THESE LINES - ENABLE VIRTUALS IN JSON**
tableSchema.set('toJSON', { virtuals: true });
tableSchema.set('toObject', { virtuals: true });

export default mongoose.model("Table", tableSchema);
