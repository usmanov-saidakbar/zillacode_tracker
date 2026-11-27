import json
from constants import (
    FLASK_DEBUG,
    ORIGINS,
    pandas_problem_start,
    problems,
    pyspark_problem_start,
    scala_problem_start,
)
from flask import Flask, request
from flask_cors import CORS
from tools import logger, extract_function, format_pyspark_error, send_code
from progress import normalize_email, record_solve, get_progress
from waitress import serve


app = Flask(__name__)

CORS(app, origins=ORIGINS)


@app.route("/get_problem", methods=["POST"])
def get_problem():
    logger("Start get_problem()")

    data = json.loads(request.data)

    logger(request.headers)

    problem = problems[data["problem"]]

    return {"response": problem}


@app.route("/run_code", methods=["POST"])
def run_code():
    result = _run_code()

    # Progress tracking: if an email was sent along and the submission passed
    # every test, remember it. Never let tracking break running code.
    try:
        data = json.loads(request.data)
        email = normalize_email(data.get("email"))
        response = result.get("response")
        if email and isinstance(response, str) and response.strip() == "Problem Correct!":
            result["new_solve"] = record_solve(email, data["problem"], data["language"])
            result["progress"] = get_progress(email)
    except Exception as e:
        logger(f"Could not record progress: {e}")

    return result


def _run_code():
    logger("Start run_code()")

    data = json.loads(request.data)

    logger(data)

    problem = data["problem"]

    language = data["language"]

    if language == "pyspark":
        problem_start = pyspark_problem_start
    elif language == "scala":
        problem_start = scala_problem_start
    elif language == "pandas":
        problem_start = pandas_problem_start

    if language == "snowflake":

        payload = send_code({"to_run": data["to_run"], "tests": problems[problem]["tests"]}, language, problem)

        return {"response": payload["result"]}

    parsed_function_dict = extract_function(data["to_run"], problem_start, problem)

    if parsed_function_dict.get("Error"):

        return {"response": {"errorMessage": parsed_function_dict["Error"]}}

    payload = send_code({"to_run": parsed_function_dict["just_function"], "tests": problems[problem]["tests"]}, language, problem)

    if language in ("pyspark", "pandas") and not payload.get("result") and payload.get("result") != []:

        error_message = format_pyspark_error(payload["errorMessage"], parsed_function_dict["function_starting_line_num"], parsed_function_dict["test_num_starting_lines"])

        return {"response": {"errorMessage": error_message}}

    return {"response": payload["result"]}


@app.route("/progress", methods=["POST"])
def progress():
    data = json.loads(request.data)

    email = normalize_email(data.get("email"))

    if not email:
        return {"error": "Please enter a valid email address."}, 400

    return get_progress(email)


if __name__ == "__main__":
    if FLASK_DEBUG:
        app.run(debug=True, host="0.0.0.0", port=5001)
    else:
        serve(app, host="0.0.0.0", port=5001)
