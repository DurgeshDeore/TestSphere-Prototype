// client/app.js
import dotenv from 'dotenv';
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import Problem from './models/problem.model.js';

dotenv.config();

const PORT = process.env.PORT || 5021;
const MONGO_URI = process.env.MONGO_URL || process.env.MONGO_URI; 

const app = express();
app.use(cors({
    origin: 'http://localhost:5175', 
    methods: ['GET', 'POST'],
    credentials: true,
}));
app.use(express.json());

app.get('/api/problems', async (req, res) => {
    try {
        const problems = await Problem.find({}, 'title slug difficulty');
        res.json(problems);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/problems/:slug', async (req, res) => {
    try {
        const problem = await Problem.findOne({ slug: req.params.slug });
        if (!problem) return res.status(404).json({ message: 'Problem not found' });
        res.json(problem);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

mongoose.connect(MONGO_URI)
    .then(async () => {
        console.log('Connected to DB');
        
        const count = await Problem.countDocuments();
        if (count === 0) {
            await Problem.create({
                title: "Two Times",
                slug: "two-times",
                description: "Given an integer `n`, return its value multiplied by 2.",
                difficulty: "Easy",
                starterTemplates: {
                    javascript: "function twoTimes(n) {\n    // Write your code here\n    \n}",
                    python: "def two_times(n):\n    # Write your code here\n    pass"
                },
                testCases: [
                    { input: "5", expected: "10" },
                    { input: "12", expected: "24" },
                    { input: "-3", expected: "-6" }
                ]
            });
        }
    })
    .catch(err => console.error('MongoDB Connection Error:', err));

app.listen(PORT, () => console.log(`Server running on${PORT}`));