import os
from google import genai
import subprocess
import tempfile
import textwrap
import sys
from pydantic import BaseModel
import json

from dotenv import load_dotenv
load_dotenv() 

client = genai.Client(api_key = os.getenv("GEMINI_API_KEY"))

print(os.getenv("GEMINI_API_KEY"))

class QuestionOutput(BaseModel):
  problem_statement: str
  example_input: str
  example_output: str
  test_case_script: str
  
def init_and_run_model(system_prompt, user_prompt, structured = False):
    response = None
    #model = "gemini-3-flash-preview"
    model = "gemini-2.5-flash"
    if structured:
        response = client.models.generate_content(
            model=model,
            contents=user_prompt,
            config={
                "system_instruction": system_prompt,
                "response_mime_type": "application/json",
                "response_json_schema": QuestionOutput.model_json_schema(),
            }
        )
    else:
        response = client.models.generate_content(
            model=model,
            contents=user_prompt,
            config={
                "system_instruction": system_prompt
            }
        )
    return response
#- There should be a master function that can be invoked in main that returns a list of outcomes where each unit test is an element

    #return model.generate_content(user_prompt).text

#prompt generator

def generate_question(category) -> QuestionOutput:
    print(category)
    system_prompt = f"You are a Python programming problem generator for beginners. Your task is to generate a SINGLE beginner-level Python problem focused on {category}. Write a Python script containing unit tests to test the code. You MUST follow all rules exactly. You MUST return valid JSON only. Do NOT include explanations or solutions."
    user_prompt = f"""Generate ONE very simple Python problem for middle schoolers with the following parameters: 
Category: {category}
Difficulty: beginner

Rules:
- Do NOT include the solution.
- Do NOT include hints.
- All test cases must use ONLY `assert` statements of the form:
      assert function_call(args) == expected, "Failed for args"
- Do NOT include `unittest` or any import statements.
- Do NOT include explanations, comments, or any extra code.

Return output in EXACTLY this JSON format:

{{
  "problem_statement": "",
  "example_input": "",
  "example_output": "",
  "test_case_script": ""
}}
"""

    output = init_and_run_model(system_prompt=system_prompt, user_prompt=user_prompt, structured=True).parsed
    return output

import tempfile
import subprocess
import json
import textwrap

def run_student_code(student_code: str, test_case_script: str):
    wrapper_code = f"""
import json

{student_code}

results = {{"correct": [], "incorrect": []}}

def check_case(input_val, expected, actual):
    entry = {{"input": input_val, "expected": expected, "actual": actual}}
    if expected == actual:
        results["correct"].append(entry)
    else:
        results["incorrect"].append(entry)

for line in {json.dumps(test_case_script.splitlines())}:
    line = line.strip()
    if not line or not line.startswith("assert"):
        continue
    import re
    m = re.match(r'''assert (.+) == (.+),\\s*["']Failed for (.+)["']''', line)
    if m:
        expr, expected, inp = m.groups()
        try:
            actual = eval(expr)
            check_case(inp, eval(expected), actual)
        except Exception as e:
            check_case(inp, eval(expected), str(e))

print(json.dumps(results))
"""
    with tempfile.NamedTemporaryFile(mode="w", suffix=".py", delete=False) as f:
        f.write(wrapper_code)
        temp_file = f.name
    try:
        result = subprocess.run(
            ["python3", temp_file],
            capture_output=True,
            text=True,
            timeout=5
        )
        if result.stderr:
            filtered_stderr = "\n".join(
                line for line in result.stderr.splitlines()
                if "Debugger warning" not in line
            )
            if filtered_stderr:
                print("STDERR:", filtered_stderr)

        return json.loads(result.stdout)
    finally:
        import os
        os.remove(temp_file)

def init_debugger(student_code, results):
    system_prompt = """You are a Python debugging assistant for beginners.

Your job is to explain WHY a program produced incorrect output in one brief sentence.

Rules:
- Do NOT provide corrected code.
- Do NOT provide full solutions.
- Do NOT rewrite the student's code.
- Explain the mistake conceptually and briefly.
- Assume the student is a beginner.
"""
    user_prompt = f"""A student wrote the following Python code:

{student_code}

The following test cases failed:

{results['incorrect']}

Explain the likely mistake for each case in simple terms. Return a list of explanations with the same index as results.
Do NOT provide corrected code.
Do NOT describe the full solution.
 """

    output = init_and_run_model(system_prompt=system_prompt, user_prompt=user_prompt).text
    print("167",output)
    return output