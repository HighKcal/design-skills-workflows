"""Execute the two pinned parent/descendant queries against a synthetic tree."""
from pathlib import Path
import sqlite3
import sys


def relations(queries, shape):
    rows = [tuple(map(int, item.split(":"))) for item in shape.split(",")]
    if not all(0 <= parent < key <= 50 and deleted in (0, 1) for key, parent, deleted in rows):
        raise ValueError("Not a synthetic tree")
    with sqlite3.connect(":memory:") as db:
        db.execute("CREATE TABLE tasks (_id INTEGER PRIMARY KEY, parent INTEGER, deleted INTEGER)")
        db.executemany("INSERT INTO tasks VALUES(?,?,?)", rows)
        for key, _, _ in rows:
            yield (key, *([r[0] for r in db.execute(sql, {"ids": key, "parent": key})] for sql in queries))


if __name__ == "__main__":
    statements = [(Path(__file__).parent / (name + ".sql")).read_text()
                  for name in ("children", "parents")]
    for key, children, parents in relations(statements, sys.argv[1]):
        print(key, ",".join(map(str, children)), ",".join(map(str, parents)), sep="|")
