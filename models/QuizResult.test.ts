import { describe, expect, it } from 'vitest'
import mongoose from 'mongoose'
import QuizResultModel from './QuizResult'

// Mongoose 9 rejects models that type _id as a string. These pin down what the
// corrected types claim: ids are ObjectIds on the server and turn into strings
// only when the document is serialized for the browser.
describe('QuizResultSchema ids', () => {
  const USER_ID = '507f1f77bcf86cd799439011'

  function buildResult() {
    return new QuizResultModel({
      userId: new mongoose.Types.ObjectId(USER_ID),
      archetype: 'Realist',
      score: 5,
      answers: { responses: {}, scores: {}, totalQuestions: 0, completedAt: '' },
    })
  }

  it('holds _id and userId as ObjectIds on the document', () => {
    const doc = buildResult()

    expect(doc._id).toBeInstanceOf(mongoose.Types.ObjectId)
    expect(doc.userId).toBeInstanceOf(mongoose.Types.ObjectId)
  })

  it('serializes _id and userId to plain strings in a JSON response', () => {
    const doc = buildResult()
    const json = JSON.parse(JSON.stringify(doc))

    expect(json._id).toBe(doc._id.toString())
    expect(json.userId).toBe(USER_ID)
  })
})
