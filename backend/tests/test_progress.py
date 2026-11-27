"""Progress tracking tests. Spark/Lambda is stubbed so these run without Docker."""

import importlib

import pytest

import progress
import tools

PYSPARK_START = (
    "from pyspark.sql import SparkSession\nfrom pyspark.sql import functions as F\nfrom pyspark.sql import Window as W\n"
    "import pyspark\nimport datetime\nimport json\n\nspark = SparkSession.builder.appName('run-pyspark-code').getOrCreate()\n\n"
)
PANDAS_START = "import pandas as pd\nimport numpy as np\nimport datetime\nimport json\nimport math\nimport re\n\n"
CODE = {
    "pyspark": PYSPARK_START + "def etl(df):\n\treturn df",
    "pandas": PANDAS_START + "def etl(df):\n\treturn df",
}


@pytest.fixture(autouse=True)
def temp_db(tmp_path, monkeypatch):
    monkeypatch.setattr(progress, "DB_PATH", str(tmp_path / "progress.db"))


@pytest.fixture
def stub_spark(monkeypatch):
    """Make send_code return whatever the test sets in result['value']."""
    result = {"value": {"result": "Problem Correct!"}}
    import app as app_module

    monkeypatch.setattr(app_module, "send_code", lambda *a, **k: result["value"])
    return result


def run(client, email="Me@Example.com", problem="1", language="pyspark"):
    body = {"problem": problem, "language": language, "to_run": CODE[language]}
    if email is not None:
        body["email"] = email
    return client.post("/run_code", json=body)


def test_normalize_email():
    assert progress.normalize_email("  Me@Example.COM ") == "me@example.com"
    assert progress.normalize_email("nope") is None
    assert progress.normalize_email("a@b") is None
    assert progress.normalize_email(None) is None
    assert progress.normalize_email(123) is None


def test_progress_requires_valid_email(client):
    assert client.post("/progress", json={"email": "bad"}).status_code == 400
    assert client.post("/progress", json={}).status_code == 400


def test_new_user_has_empty_progress(client):
    data = client.post("/progress", json={"email": "new@example.com"}).json
    assert data["email"] == "new@example.com"
    assert data["solved_problems"] == []
    assert data["solves"] == []


def test_correct_solution_is_recorded(client, stub_spark):
    res = run(client).json

    assert res["response"] == "Problem Correct!"
    assert res["new_solve"] is True
    assert res["progress"]["solved_problems"] == [1]

    # email casing / whitespace does not create a second user
    data = client.post("/progress", json={"email": " ME@example.com "}).json
    assert data["solved_problems"] == [1]
    assert data["solves"][0]["language"] == "pyspark"
    assert data["solves"][0]["solved_at"].endswith("Z")


def test_resolving_same_problem_and_language_is_not_double_counted(client, stub_spark):
    assert run(client).json["new_solve"] is True
    again = run(client).json
    assert again["new_solve"] is False
    assert len(again["progress"]["solves"]) == 1


def test_other_language_counts_as_new_solve_but_same_problem(client, stub_spark):
    run(client, language="pyspark")
    res = run(client, language="pandas").json
    assert res["new_solve"] is True
    assert res["progress"]["solved_problems"] == [1]
    assert len(res["progress"]["solves"]) == 2


def test_progress_is_per_email(client, stub_spark):
    run(client, email="a@example.com", problem="1")
    run(client, email="b@example.com", problem="2")
    assert client.post("/progress", json={"email": "a@example.com"}).json["solved_problems"] == [1]
    assert client.post("/progress", json={"email": "b@example.com"}).json["solved_problems"] == [2]


def test_incorrect_solution_is_not_recorded(client, stub_spark):
    stub_spark["value"] = {"result": "INCORRECT\n\nINPUT: ..."}
    res = run(client).json
    assert "new_solve" not in res
    assert client.post("/progress", json={"email": "me@example.com"}).json["solved_problems"] == []


def test_no_email_still_runs_and_records_nothing(client, stub_spark):
    res = run(client, email=None).json
    assert res["response"] == "Problem Correct!"
    assert "progress" not in res


def test_invalid_email_still_runs_and_records_nothing(client, stub_spark):
    res = run(client, email="not-an-email").json
    assert res["response"] == "Problem Correct!"
    assert "progress" not in res


def test_tracking_failure_never_breaks_run_code(client, stub_spark, monkeypatch):
    import app as app_module

    def boom(*a, **k):
        raise RuntimeError("disk full")

    monkeypatch.setattr(app_module, "record_solve", boom)
    res = run(client)
    assert res.status_code == 200
    assert res.json["response"] == "Problem Correct!"
