"""Run with python3 lab_tests.py. Uses isolated temporary files and no Codex calls."""
import json
import base64
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest


ROOT = Path(__file__).resolve().parent
LAB = ROOT / "lab.py"
if not LAB.is_file():
    LAB = ROOT / "app/lab.py"


class LabTests(unittest.TestCase):
    def setUp(self):
        work = tempfile.TemporaryDirectory(prefix="design-lab-test-")
        self.addCleanup(work.cleanup)
        self.root = Path(work.name)
        shutil.copyfile(LAB, self.root / "lab.py")
        self.write("brief/task.md", "긴 한글 프로젝트명으로 승인 요청을 찾는다.")
        self.write("bench/criteria.md", "테스트용 비교 방식 1")
        self.write("draft/SKILL.md", "첫 후보")
        self.write("draft/references/메모.txt", "관련 자료")
        self.run_dir = self.root / "runs/0001"

    def write(self, path, data):
        file = self.root / path
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_text(data, encoding="utf-8")
        return file

    def cli(self, *args, ok=True):
        proc = subprocess.run(
            [sys.executable, "-I", str(self.root / "lab.py"), *args],
            cwd=self.root, stdin=subprocess.DEVNULL, capture_output=True,
            text=True, encoding="utf-8", timeout=15,
        )
        detail = f"lab.py {' '.join(args)}\n{proc.stdout}\n{proc.stderr}"
        if ok:
            self.assertEqual(proc.returncode, 0, detail)
        else:
            self.assertGreater(proc.returncode, 0, detail)
            self.assertNotIn("Traceback", proc.stderr, detail)
        return proc.stdout

    def state(self):
        return json.loads((self.run_dir / "state.json").read_text(encoding="utf-8"))

    def begin(self, index=1):
        self.run_dir = self.root / f"runs/{index:04d}"
        self.cli("begin")
        self.assertEqual(self.state()["stage"], "making")

    def make_outputs(self):
        for side in ("before", "after"):
            self.write(self.run_dir / side / "out/result.txt", f"{side} mock")

    def review(self):
        self.make_outputs()
        self.cli("pair")
        self.write(self.run_dir / "review.md", "모의 자료 두 개를 확인했다.")
        self.cli("reveal")

    def decide(self, verdict, ok=True):
        self.cli("decide", verdict, "--reason", "모의 판단 근거", "--next", "다음 실험", ok=ok)
        if ok:
            self.assertEqual(self.state()["stage"], "closed")
            self.assertEqual(self.state()["decision"], verdict)

    def test_adopt_export_and_use_approved_snapshot(self):
        self.assertIn("ready", self.cli("status"))
        self.cli("export", ok=False)
        self.begin()
        self.assertIsNone(self.state()["baseline"])
        self.review()
        self.decide("adopt")
        self.write("draft/SKILL.md", "다음 후보")
        self.cli("export")
        self.cli("export")
        export = self.root / "exports/0001"
        self.assertEqual((export / "SKILL.md").read_text(encoding="utf-8"), "첫 후보")
        self.assertEqual((export / "references/메모.txt").read_text(encoding="utf-8"), "관련 자료")
        self.begin(2)
        self.assertEqual(self.state()["baseline"], "runs/0001/frozen/draft")
        self.assertEqual(self.state()["inputs"]["baseline"], self.state_of_first()["inputs"]["draft"])

    def state_of_first(self):
        return json.loads((self.root / "runs/0001/state.json").read_text(encoding="utf-8"))

    def test_keep_and_hold_never_replace_approved(self):
        self.begin()
        self.review()
        self.decide("adopt")
        for index, verdict in enumerate(("keep", "hold"), 2):
            self.write("draft/SKILL.md", f"후보 {index}")
            self.begin(index)
            self.assertEqual(self.state()["baseline"], "runs/0001/frozen/draft")
            self.review()
            self.decide(verdict)
            self.assertIn("다음 실험", self.cli("status"))
        self.cli("export")
        self.assertEqual([p.name for p in (self.root / "exports").iterdir()], ["0001"])

    def test_seed_is_a_baseline_but_not_an_approved_export(self):
        self.write("seed/SKILL.md", "배포 전의 원본")
        self.begin()
        self.assertEqual(self.state()["baseline"], "seed")
        self.review()
        self.decide("keep")
        self.cli("export", ok=False)

    def test_missing_or_empty_inputs_do_not_start_run(self):
        shutil.rmtree(self.root / "bench")
        self.cli("begin", ok=False)
        (self.root / "bench").mkdir()
        self.cli("begin", ok=False)
        self.write("bench/criteria.md", "")
        self.cli("begin", ok=False)
        self.write("bench/criteria.md", "복구한 자료")
        self.begin()

    def test_empty_outputs_do_not_consume_pair(self):
        self.begin()
        self.cli("pair", ok=False)
        self.write(self.run_dir / "before/out/result.txt", "대조군")
        self.write(self.run_dir / "after/out/result.txt", "")
        self.cli("pair", ok=False)
        self.assertFalse((self.run_dir / "pair").exists())
        self.assertEqual(self.state()["stage"], "making")
        self.make_outputs()
        self.cli("pair")
        self.assertEqual(self.state()["stage"], "reviewing")

    def test_restart_and_blind_pair_no_images(self):
        self.begin()
        self.cli("begin", ok=False)
        self.cli("reveal", ok=False)
        self.make_outputs()
        self.cli("pair")
        self.assertNotIn("A =", self.cli("status"))
        self.cli("pair", ok=False)
        self.cli("reveal", ok=False)
        self.write(self.run_dir / "review.md", "   \n")
        self.cli("reveal", ok=False)
        self.decide("adopt", ok=False)
        self.write(self.run_dir / "review.md", "독립 검토 기록")
        self.decide("adopt", ok=False)
        result = self.cli("reveal")
        self.assertEqual(result, self.cli("reveal"))
        self.assertEqual(self.state()["stage"], "revealed")
        self.assertCountEqual(self.state()["order"], ["before", "after"])
        for label, source in zip(("A", "B"), self.state()["order"]):
            self.assertIn(f"{label} = {source}", result)
            paired = self.run_dir / "pair" / label / "out/result.txt"
            self.assertEqual(paired.read_text(encoding="utf-8"), f"{source} mock")
        self.cli("decide", "adopt", "--reason", " ", "--next", "다음", ok=False)
        self.cli("decide", "adopt", "--reason", "근거", "--next", " ", ok=False)
        self.decide("hold")
        self.decide("adopt", ok=False)

    def test_input_change_and_exact_restore(self):
        self.begin()
        self.make_outputs()
        for base in (self.root, self.run_dir / "frozen"):
            for name in ("brief/task.md", "bench/criteria.md", "draft/references/메모.txt"):
                with self.subTest(path=base / name):
                    p = base / name
                    saved = p.read_bytes()
                    p.write_bytes(b"x" * len(saved))
                    self.cli("pair", ok=False)
                    p.write_bytes(saved)
        self.cli("pair")

    def test_changed_outputs_or_pair_require_recheck(self):
        self.begin()
        self.review()
        for name in ("before/out/result.txt", "after/out/result.txt",
                     "pair/A/out/result.txt", "pair/B/out/result.txt"):
            with self.subTest(path=name):
                p = self.run_dir / name
                saved = p.read_bytes()
                p.write_bytes(b"y" * len(saved))
                self.decide("adopt", ok=False)
                p.write_bytes(saved)
        self.write(self.run_dir / "after/views/new.txt", "나중에 추가한 자료")
        self.decide("adopt", ok=False)
        self.decide("invalid")
        self.begin(2)
        self.assertIsNone(self.state()["baseline"])

    def test_moving_benchmark_mid_review_requires_new_round(self):
        self.begin()
        self.review()
        self.write("bench/criteria.md", "다른 비교 방식")
        self.cli("status", ok=False)
        self.decide("adopt", ok=False)
        self.decide("invalid")
        self.begin(2)
        self.assertNotEqual(self.state()["inputs"]["bench"], self.state_of_first()["inputs"]["bench"])

    def test_changed_review_cannot_be_revealed_or_adopted(self):
        self.begin()
        self.review()
        self.write(self.run_dir / "review.md", "버전 확인 후 바꾼 기록")
        self.cli("reveal", ok=False)
        self.decide("adopt", ok=False)
        self.decide("invalid")
        self.cli("export", ok=False)

    def test_interrupted_pair_kept_for_recovery(self):
        self.begin()
        self.make_outputs()
        leftover = self.write(self.run_dir / "pair/note.txt", "복구 필요")
        self.cli("pair", ok=False)
        self.decide("invalid")
        self.begin(2)
        self.assertEqual(leftover.read_text(encoding="utf-8"), "복구 필요")
        self.review()
        self.decide("adopt")

    def test_do_not_overwrite_modified_export_or_trust_broken_baseline(self):
        self.begin()
        self.review()
        self.decide("adopt")
        self.cli("export")
        edited = self.write("exports/0001/SKILL.md", "사용자 편집")
        self.cli("export", ok=False)
        self.assertEqual(edited.read_text(encoding="utf-8"), "사용자 편집")
        self.write("runs/0001/frozen/draft/SKILL.md", "채택본 변경")
        self.cli("begin", ok=False)
        self.cli("status", ok=False)


    def test_optional_contact_sheet(self):
        self.begin()
        self.make_outputs()
        pixel = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=")
        for side in ("before","after"):
            (self.run_dir / side / "views" / "private_NAME.png").write_bytes(pixel)
        shutil.copyfile(LAB.with_name("review_page.py"), self.root / "review_page.py")
        proc = subprocess.run([sys.executable, "lab.py", "pair"], cwd=self.root,
                              capture_output=True, text=True, timeout=15)
        self.assertEqual(proc.returncode, 0, proc.stderr)
        preview = self.run_dir / "compare.html"
        data = preview.read_text(encoding="utf-8")
        self.assertEqual(data.count("data:image/png;base64,"), 2)
        self.assertNotIn("private_NAME",data)
        self.assertNotIn(str(self.root),data)
        self.assertIn("#0001", data)
        self.write(self.run_dir / "review.md", "화면 확인")
        preview.write_text("무관한 화면", encoding="utf-8")
        self.cli("reveal", ok=False)
        preview.write_text(data,encoding="utf-8")
        self.cli("reveal")
        self.decide("hold")


if __name__ == "__main__":
    unittest.main(verbosity=2)
