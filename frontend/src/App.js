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

      {/* Results Section */}
      <div className="border rounded p-4 bg-gray-50">
        <h2 className="text-xl font-semibold mb-2">Test Results</h2>
        <pre className="whitespace-pre-wrap">{results ? JSON.stringify(results, null, 2) : "No results yet."}</pre>
      </div>

      {/* Debugger Section */}
      <div className="border rounded p-4 bg-gray-50">
  <h2 className="text-xl font-semibold mb-2">Debugger Explanations</h2>
  <div className="whitespace-pre-wrap font-mono text-sm">
    {debuggerExplanations 
      ? (typeof debuggerExplanations === 'string' 
          ? debuggerExplanations 
          : JSON.stringify(debuggerExplanations, null, 2))
      : "No explanations yet."}
  </div>
</div>
    </div>
  );
}
