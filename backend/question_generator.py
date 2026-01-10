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
    model = "gemini-2.5-flash-lite"
    #model = "gemini-2.5-flash"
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

def run_student_code(student_code: str, test_case_script: str):
    results = {"correct": [], "incorrect": []}

    try:
        compiled_code = compile(student_code, "<string>", "exec")
    except Exception as e:
        for idx, line in enumerate(test_case_script.splitlines()):
            if line.strip().startswith("assert"):
                results["incorrect"].append({
                    "input": f"Test {idx+1}",
                    "expected": "unknown",
                    "actual": "",
                    "error": str(e)
                })
        return results

    local_vars = {}
    try:
        exec(compiled_code, {}, local_vars)
    except Exception as e:
        for idx, line in enumerate(test_case_script.splitlines()):
            if line.strip().startswith("assert"):
                results["incorrect"].append({
                    "input": f"Test {idx+1}",
                    "expected": "unknown",
                    "actual": "",
                    "error": str(e)
                })
        return results

    import re
    for line in test_case_script.splitlines():
        line = line.strip()
        if not line.startswith("assert"):
            continue

        m = re.match(r'''assert (.+) == (.+),\s*["']Failed for (.+)["']''', line)
        if not m:
            continue

        expr, expected, inp = m.groups()
        try:
            input_val = eval(inp, {}, local_vars)
        except:
            input_val = inp
        try:
            expected_val = eval(expected, {}, local_vars)
        except:
            expected_val = expected

        try:
            actual_val = eval(expr, {}, local_vars)
            entry = {"input": input_val, "expected": expected_val, "actual": actual_val, "error": ""}
            if actual_val == expected_val:
                results["correct"].append(entry)
            else:
                results["incorrect"].append(entry)
        except Exception as e:
            results["incorrect"].append({
                "input": input_val,
                "expected": expected_val,
                "actual": "",
                "error": str(e)
            })

    return results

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

    output_text = init_and_run_model(system_prompt=system_prompt, user_prompt=user_prompt).text
    print("Debugger Output Text:", output_text)
    
    try:
        # Try to parse the AI output as JSON list
        explanations = json.loads(output_text)
        if isinstance(explanations, list):
            return explanations
        else:
            return [str(explanations)]
    except:
        # fallback to single string explanation for all failed tests
        return [output_text] * len(results.get("incorrect", []))