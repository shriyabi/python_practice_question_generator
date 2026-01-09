from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from question_generator import generate_question, run_student_code, init_debugger, QuestionOutput

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins= [
    "http://localhost:3000",
    "http://127.0.0.1:3000"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

#pydantic models
class CategoryRequest(BaseModel):
    category: str

class SubmitCodeRequest(BaseModel):
    student_code: str
    test_case_script: str
    

@app.post("/generate_problem")
async def generate_problem(data: CategoryRequest):
    category = data.category
    if not category:
        return {"error": "Category is required"}

    try:
        question = generate_question(category)
        return {
            "problem": {
                "category": category,
                "problem_statement": question["problem_statement"],
                "example_input": question["example_input"],
                "example_output": question["example_output"],
                "test_case_script": question["test_case_script"]
            }
        }
    except Exception as e:
        return {"error": str(e)}


@app.post("/submit_code")
async def submit_code(data: SubmitCodeRequest):
    student_code = data.student_code
    test_case_script = data.test_case_script

    if not student_code or not test_case_script:
        return {"error": "student_code, test_case_script are required"}

    try:
        results = run_student_code(student_code, test_case_script)
        if(results.get("incorrect") is not None):
            explanations = init_debugger(student_code, results)
        else:
            explanations = "All test cases passed. No debugger explanations needed."
        print("Debugger Explanations:", explanations)
        return {
            "results": results,
            "debugger_explanations": explanations
        }
    except Exception as e:
        return {"error": str(e)}
