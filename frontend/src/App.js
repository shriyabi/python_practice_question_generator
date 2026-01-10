import { useState } from "react";

export default function CodeGrader() {
  const [category, setCategory] = useState("if/elif/else statements");
  const [studentCode, setStudentCode] = useState("");
  const [problem, setProblem] = useState(null);
  const [results, setResults] = useState(null);
  const [debuggerExplanations, setDebuggerExplanations] = useState(null);
  const [loadingProblem, setLoadingProblem] = useState(false);
  const [loadingResults, setLoadingResults] = useState(false);

  // Fetch problem for selected category
  const fetchProblem = async () => {
    setLoadingProblem(true);
    try {
      const response = await fetch("http://127.0.0.1:5000/generate_problem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category: category }),
      });
      const data = await response.json();
      if (data.error) alert(data.error);
      else setProblem(data.problem);
      console.log(data);
    } catch (err) {
      alert(`Error fetching problem: ${err}`);
    } finally {
      setLoadingProblem(false);
    }
  };

  // Submit student code
  const handleSubmit = async () => {
    if (!studentCode) {
      alert("Please enter your Python code.");
      return;
    }
    if (!problem) {
      alert("Please fetch a problem first.");
      return;
    }

    setLoadingResults(true);
    setResults(null);
    setDebuggerExplanations(null);

    try {
      const response = await fetch("http://127.0.0.1:5000/submit_code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          student_code: studentCode,
          test_case_script: problem.test_case_script,
        }),
      });
      const data = await response.json();
      if (data.error) alert(data.error);
      else {
        setResults(data.results);
        setDebuggerExplanations(data.debugger_explanations);
      }
      console.log(data);
    } catch (err) {
      alert(`Error submitting code: ${err}`);
    } finally {
      setLoadingResults(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Tab") {
      e.preventDefault(); // Stop focus from leaving the textarea

      const { selectionStart, selectionEnd } = e.target;
      const value = e.target.value;

      // Insert tab character (4 spaces is standard for Python)
      const tabString = "    ";
      const newValue =
        value.substring(0, selectionStart) +
        tabString +
        value.substring(selectionEnd);

      setStudentCode(newValue);

      setTimeout(() => {
        e.target.selectionStart = e.target.selectionEnd = selectionStart + tabString.length;
      }, 0);
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      <h1 className="text-3xl font-bold">Python Code Grader</h1>

      <div>
        <label className="block mb-2 font-semibold">Select Category:</label>
        <select
          className="border p-2 rounded w-full md:w-1/3"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="if/elif/else statements">if/elif/else statements</option>
          <option value="loops">loops</option>
          <option value="functions">functions</option>
          <option value="lists">lists</option>
          <option value="strings">strings</option>
        </select>
        <button
          className="bg-green-600 text-white py-2 ml-2 px-4 rounded mt-2 hover:bg-green-700"
          onClick={fetchProblem}
          disabled={loadingProblem}
        >
          {loadingProblem ? "Loading..." : "Fetch Problem"}
        </button>
      </div>

      <div className="flex flex-col md:flex-row gap-6">
        {/* Problem Section */}
        <div className="flex-1">
          <h2 className="text-xl font-semibold mb-2">Problem</h2>
          <div className="border rounded p-4 h-[300px] overflow-auto bg-gray-50">
            {problem ? (
              <div className="space-y-2">
                <div><strong>Category:</strong> {category}</div>
                <div><strong>Problem:</strong> {problem.problem_statement}</div>
                <div><strong>Example Input:</strong> {problem.example_input}</div>
                <div><strong>Example Output:</strong> {problem.example_output}</div>
              </div>
            ) : (
              <em>Select a category and click "Fetch Problem" to see the problem.</em>
            )}
          </div>
        </div>

        {/* Student Code Section */}
        <div className="flex-1 flex flex-col">
          <h2 className="text-xl font-semibold mb-2">Student Code</h2>
          <textarea
            className="border rounded p-2 h-[300px] font-mono text-sm flex-1 mb-2 resize-none"
            placeholder="Write your Python code here..."
            value={studentCode}
            onChange={(e) => setStudentCode(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <button
            className="bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700"
            onClick={handleSubmit}
            disabled={loadingResults}
          >
            {loadingResults ? "Running..." : "Submit Code"}
          </button>
        </div>
      </div>

      {/* Combined Test Results + Debugger */}
      <div className="border rounded p-4 bg-gray-50">
        <h2 className="text-xl font-semibold mb-4">Test Results</h2>

        {results ? (
          <div className="flex flex-wrap gap-4">
            {/* Correct Test Cases */}
            {results.correct.map((tc, idx) => (
              <div
                key={`correct-${idx}`}
                className="bg-green-50 border border-green-400 rounded p-2 min-w-[250px]"
              >
                <div className="text-green-800 font-semibold">
                  Correct Test Case {idx + 1}
                </div>
                <div className="text-sm">
                  <strong>Input:</strong> {tc.input} | <strong>Expected:</strong> {tc.expected} | <strong>Actual:</strong> {tc.actual}
                </div>
              </div>
            ))}

            {/* Incorrect Test Cases */}
            {results.incorrect.map((tc, idx) => (
  <div key={idx} className="flex flex-col border border-red-400 bg-red-50 rounded p-3 min-w-[220px]">
    <div><strong>Input:</strong> {tc.input} | <strong>Expected:</strong> {tc.expected} | <strong>Actual:</strong> {tc.actual}</div>
    {tc.error && <div className="text-red-700"><strong>Error:</strong> {tc.error}</div>}
    {debuggerExplanations[idx] && <div className="mt-1 text-sm text-red-600">💡 {debuggerExplanations[idx]}</div>}
  </div>
))}


            {/* {results.incorrect.map((tc, idx) => (
              <div
                key={`incorrect-${idx}`}
                className="bg-red-50 border border-red-400 rounded p-2 min-w-[250px]"
              >
                <div className="text-red-700 font-semibold">
                  Incorrect Test Case {idx + 1}
                </div>
                <div className="text-sm">
                  <strong>Input:</strong> {tc.input} | <strong>Expected:</strong> {tc.expected} | <strong>Actual:</strong> {tc.actual}
                </div>
                {debuggerExplanations && debuggerExplanations[idx] && (
                  <div className="mt-2 text-red-600 text-sm font-mono">
                    💡 {debuggerExplanations[idx]}
                  </div>
                )}
              </div>
            ))} */}
          </div>
        ) : (
          <em>No test results yet.</em>
        )}
      </div>


    </div>
  );
}