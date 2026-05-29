import React, { useState, useEffect } from 'react';

export default function App() {
    const [problems, setProblems] = useState([]);
    const [selectedProblem, setSelectedProblem] = useState(null);
    const [selectedLanguage, setSelectedLanguage] = useState('javascript');
    const [userCode, setUserCode] = useState('');
    const [pyodide, setPyodide] = useState(null);
    const [engineReady, setEngineReady] = useState(false);
    const [results, setResults] = useState([]);
    const [running, setRunning] = useState(false);

    const BACKEND_URL = 'http://localhost:5021';

    useEffect(() => {
        fetch(`${BACKEND_URL}/api/problems`)
            .then(res => res.json())
            .then(data => setProblems(data))
            .catch(err => console.error(err));

        const script = document.createElement('script');
        script.src = "https://cdn.jsdelivr.net/pyodide/v0.25.0/full/pyodide.js";
        script.async = true;
        script.onload = async () => {
            try {
                const instance = await window.loadPyodide();
                setPyodide(instance);
                setEngineReady(true);
            } catch (err) {
                console.error(err);
            }
        };
        document.body.appendChild(script);
    }, []);

    const loadProblem = (slug) => {
        fetch(`${BACKEND_URL}/api/problems/${slug}`)
            .then(res => res.json())
            .then(data => {
                setSelectedProblem(data);
                setUserCode(data.starterTemplates[selectedLanguage]);
                setResults([]);
            });
    };

    const handleLangChange = (lang) => {
        setSelectedLanguage(lang);
        if (selectedProblem) {
            setUserCode(selectedProblem.starterTemplates[lang]);
        }
    };

    const runTestSuite = async () => {
        if (!selectedProblem) return;
        setRunning(true);
        const evaluationResults = [];

        for (let i = 0; i < selectedProblem.testCases.length; i++) {
            const tc = selectedProblem.testCases[i];
            let actualOutput = "";
            let errorOccurred = null;

            try {
                if (selectedLanguage === 'javascript') {
                    const funcNameMatch = userCode.match(/function\s+([a-zA-Z0-9_]+)/);
                    if (!funcNameMatch) throw new Error("Could not find valid JavaScript function declaration");
                    const funcName = funcNameMatch[1];

                    const dynamicWorker = new Function(`
                        ${userCode}
                        return ${funcName}(${tc.input});
                    `);
                    
                    let executionResult = dynamicWorker();
                    actualOutput = typeof executionResult === 'object' ? JSON.stringify(executionResult) : String(executionResult);

                } else if (selectedLanguage === 'python' && pyodide) {
                    const funcNameMatch = userCode.match(/def\s+([a-zA-Z0-9_]+)/);
                    if (!funcNameMatch) throw new Error("Could not find valid Python function declaration");
                    const funcName = funcNameMatch[1];

                    await pyodide.runPythonAsync(userCode);
                    
                    let executionResult = pyodide.runPython(`
import json
res = ${funcName}(${tc.input})
json.dumps(res) if isinstance(res, (list, dict)) else str(res)
                    `);
                    actualOutput = String(executionResult);
                }
            } catch (err) {
                errorOccurred = err.message;
            }

            evaluationResults.push({
                caseNumber: i + 1,
                input: tc.input,
                expected: tc.expected,
                actual: errorOccurred ? "Runtime Error" : actualOutput,
                error: errorOccurred,
                passed: !errorOccurred && actualOutput.replace(/\s+/g, '') === tc.expected.replace(/\s+/g, '')
            });
        }

        setResults(evaluationResults);
        setRunning(false);
    };

    return (
        <div className="container-fluid min-vh-screen bg-light py-4 text-dark font-sans">
            <div className="max-w-7xl mx-auto col-md-10 offset-md-1">
                <header className="d-flex justify-content-between align-items-center bg-white p-4 rounded shadow-sm border mb-4">
                    <div>
                        <h1 className="h3 font-weight-bold mb-1 text-primary">TestShepre Prototype</h1>
                        <p className="text-muted small mb-0">Online code execution</p>
                    </div>
                    <div className={`badge ${engineReady ? 'badge-success' : 'badge-warning'} p-2`}>
                        {engineReady ? "Engine Ready" : "Initializing..."}
                    </div>
                </header>

                <div className="row">
                    <div className="col-lg-3 mb-4">
                        <div className="bg-white p-3 rounded shadow-sm border">
                            <h2 className="h6 font-weight-bold text-uppercase text-muted mb-3">Problems</h2>
                            <div className="list-group">
                                {problems.map(prob => (
                                    <button 
                                        key={prob.slug}
                                        onClick={() => loadProblem(prob.slug)}
                                        className={`list-group-item list-group-item-action border rounded mb-2 ${selectedProblem?.slug === prob.slug ? 'active' : ''}`}
                                    >
                                        <div className="font-weight-bold small">{prob.title}</div>
                                        <span className={`badge ${prob.difficulty === 'Easy' ? 'badge-success' : 'badge-danger'} mt-1`}>{prob.difficulty}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="col-lg-9">
                        {selectedProblem ? (
                            <div className="row">
                                <div className="col-xl-6 mb-4">
                                    <div className="bg-white p-4 rounded shadow-sm border h-100">
                                        <h2 className="h4 font-weight-bold text-dark mb-2">{selectedProblem.title}</h2>
                                        <span className="badge badge-secondary mb-3">{selectedProblem.difficulty}</span>
                                        <hr />
                                        <p className="text-secondary small style-description" style={{ whiteSpace: 'pre-wrap' }}>{selectedProblem.description}</p>
                                    </div>
                                </div>

                                <div className="col-xl-6 d-flex flex-column">
                                    <div className="bg-white rounded shadow-sm border overflow-hidden d-flex flex-column flex-grow-1 mb-4">
                                        <div className="bg-light p-3 border-b d-flex justify-content-between align-items-center">
                                            <select 
                                                value={selectedLanguage} 
                                                onChange={(e) => handleLangChange(e.target.value)}
                                                className="form-control form-control-sm w-auto bg-white border"
                                            >
                                                <option value="javascript">JavaScript</option>
                                                <option value="python">Python 3 (WASM)</option>
                                            </select>
                                            <button 
                                                onClick={runTestSuite}
                                                disabled={running}
                                                className="btn btn-primary btn-sm px-4"
                                            >
                                                {running ? "Running..." : "Submit Code"}
                                            </button>
                                        </div>
                                        <textarea 
                                            value={userCode}
                                            onChange={(e) => setUserCode(e.target.value)}
                                            className="w-full p-3 bg-dark text-white font-mono small border-0 flex-grow-1"
                                            style={{ minHeight: '300px', outline: 'none', resize: 'vertical' }}
                                            spellCheck="false"
                                        />
                                    </div>

                                    {results.length > 0 && (
                                        <div className="bg-white p-3 rounded shadow-sm border">
                                            <h3 className="h6 font-weight-bold text-muted mb-3">Results</h3>
                                            <div className="space-y-2">
                                                {results.map(res => (
                                                    <div key={res.caseNumber} className={`p-3 rounded border small font-mono mb-2 ${res.passed ? 'bg-light border-success' : 'bg-light border-danger'}`}>
                                                        <div className="d-flex justify-content-between font-weight-bold mb-1">
                                                            <span>Case #{res.caseNumber}</span>
                                                            <span className={res.passed ? "text-success" : "text-danger"}
                                                            >{res.passed ? "PASSED" : "FAILED"}</span>
                                                        </div>
                                                        <div className="text-muted text-truncate">Input: {res.input}</div>
                                                        <div className="text-muted text-truncate">Expected: {res.expected}</div>
                                                        <div className={res.passed ? "text-success text-truncate" : "text-danger text-truncate"}>Actual: {res.actual}</div>
                                                        {res.error && <div className="text-danger mt-1 p-1 bg-light rounded border border-danger-subtle small text-wrap">⚠️ {res.error}</div>}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div className="bg-white p-5 rounded shadow-sm border text-center text-muted small">
                                Select a coding problem from the list to begin.
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}