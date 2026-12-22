"""Search the checked-in task catalog offline. Never execute a stored command."""
import json
import sys
import unicodedata
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]


def normalize(s):
    return "".join(unicodedata.normalize("NFKC", s).casefold().split())


def query(argv):
    manifest = ROOT / "agent.json"
    if manifest.resolve(strict=True) != manifest:
        raise RuntimeError("Unexpected manifest location")
    data = json.loads(manifest.read_text(encoding="utf-8-sig"))
    tasks = data["tasks"]
    by_id = {x["id"]: x for x in tasks}
    if not tasks or len(by_id) != len(tasks):
        raise RuntimeError("Invalid task IDs")
    if not argv or argv == ["list"]:
        return {"items": [{k: t[k] for k in ("id", "title", "en", "path")} for t in tasks]}
    if argv[0] == "search":
        words = " ".join(argv[1:]).split()
        if not words or sum(map(len, words)) > 160:
            raise ValueError("Use 1–160 search characters")
        def matches(t):
            text = normalize("|".join([t["id"], t["title"], t["en"], t["path"], *t["tags"]]))
            return all(normalize(w) in text for w in words)
        return {"items": [t for t in tasks if matches(t)]}
    if argv[0] == "show" and len(argv) == 2:
        if argv[1] not in by_id:
            raise ValueError("Unknown task ID. Run list.")
        task = by_id[argv[1]]
        rel = task["path"]
        if not isinstance(rel, str) or any(x in rel for x in (":", "\\", "\x00")) or any(p in ("", ".", "..") for p in rel.split("/")):
            raise RuntimeError("Invalid source path")
        source = (ROOT / rel).resolve(strict=True)
        if ROOT not in source.parents or not source.is_file():
            raise RuntimeError("Source outside this checkout")
        lines = source.read_text(encoding="utf-8-sig").splitlines()
        anchor = task["anchor"]
        hits = [i + 1 for i, line in enumerate(lines) if anchor in line]
        if not anchor.strip() or not hits or not task["url"].endswith("#L" + str(hits[0])):
            raise RuntimeError("Source changed. Recheck the task anchor.")
        return {"task": task, "source": {"path": task["path"], "line": hits[0],
                 "text": lines[hits[0] - 1].strip()[:300]}, "limits": data["limits"]}
    raise ValueError("Expected list, search <words> or show <id>")


def main():
    try:
        result = query(sys.argv[1:])
    except (OSError, UnicodeError, json.JSONDecodeError, KeyError, AttributeError, RuntimeError, TypeError, IndexError) as exc:
        print(json.dumps({"ok": False, "error": type(exc).__name__, "message": "Check agent.json and its source files."}), file=sys.stderr)
        return 1
    except ValueError as exc:
        print(json.dumps({"ok": False, "error": str(exc)}), file=sys.stderr)
        return 2
    sys.stdout.buffer.write((json.dumps({"ok": True, **result}, ensure_ascii=False) + "\n").encode("utf-8"))
    return 0


if __name__ == "__main__":
    sys.exit(main())
