//models/problem.model.js

import mongoose from 'mongoose'

const TestCaseSchema = new mongoose.Schema({
    input: { type: String, required: true },      
    expected: { type: String, required: true }   
});

const ProblemSchema = new mongoose.Schema({
    title: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    description: { type: String, required: true },     
    difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], default: 'Easy' },
    starterTemplates: {
        javascript: { type: String, required: true },
        python: { type: String, required: true }
    },
    testCases: [TestCaseSchema] 
}, { timestamps: true });

export default mongoose.model('Problem', ProblemSchema, 'problem');