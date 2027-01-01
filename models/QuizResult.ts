import { Schema, Document, Model } from "mongoose"
import mongoose from "mongoose"

export interface IQuizResult extends Document {
  // Types.ObjectId is the value a document holds. Schema.Types.ObjectId (used in
  // the schema below) is the column definition, not the type of an id.
  _id: mongoose.Types.ObjectId
  userId: mongoose.Types.ObjectId
  archetype: "Avoider" | "Gambler" | "Realist" | "Architect"
  score: number
  answers: {
    responses: Record<number, any>
    scores: Record<string, number>
    totalQuestions: number
    completedAt: string
  }
  sessionId?: string
  hasViewedResults: boolean
  hasWatchedFilm: boolean
  completedAt?: Date
  createdAt?: Date
  updatedAt?: Date
}

const QuizResultSchema = new Schema<IQuizResult>(
  {
    userId: { type: Schema.Types.ObjectId, required: true, ref: "User" },
    archetype: {
      type: String,
      enum: ["Avoider", "Gambler", "Realist", "Architect"],
      required: true,
    },
    score: { type: Number, required: true },
    answers: {
      responses: { type: Schema.Types.Mixed },
      scores: { type: Schema.Types.Mixed },
      totalQuestions: Number,
      completedAt: String,
    },
    sessionId: { type: String, index: true, sparse: true },
    hasViewedResults: { type: Boolean, default: false },
    hasWatchedFilm: { type: Boolean, default: false },
  },
  { timestamps: true }
)

QuizResultSchema.index({ userId: 1, createdAt: -1 })

const QuizResultModel: Model<IQuizResult> =
  mongoose.models?.QuizResult || mongoose.model<IQuizResult>("QuizResult", QuizResultSchema)

export default QuizResultModel

