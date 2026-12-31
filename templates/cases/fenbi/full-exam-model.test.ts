import {describe,it,expect} from 'vitest'
import {fullExamQuestions,fullExamSections,formatElapsed} from './full-exam-model'
describe('complete exam original fixture',()=>{
 it('has five ordered chapters and 130 independent stable question identities',()=>{
 expect(fullExamSections.map(s=>s.questions.length)).toEqual([20,35,15,40,20])
 expect(fullExamQuestions.map(q=>q.number)).toEqual(Array.from({length:130},(_,i)=>i+1))
 expect(new Set(fullExamQuestions.map(q=>q.id)).size).toBe(130)
 expect(new Set(fullExamQuestions.map(q=>q.kind))).toEqual(new Set(['single','multi','judge','fill','subjective']))
 })
 it('formats local elapsed time without resetting minutes',()=>expect([formatElapsed(0),formatElapsed(65),formatElapsed(3600)]).toEqual(['00:00','01:05','60:00']))
})
