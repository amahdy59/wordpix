"""No live API calls: verify free-only boundaries and crash-safe recording ownership."""
from datetime import datetime, timezone
import importlib.util
import json
import math
from pathlib import Path
import struct
import tempfile
import unittest
from unittest.mock import patch
from urllib.error import HTTPError
import wave

spec = importlib.util.spec_from_file_location("nadine", Path(__file__).resolve().parents[1] / "generate_heygen_nadine.py")
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class NadineTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.directory = Path(self.temp.name)
        self.item = {"id": module.identity("Hello."), "text": "Hello.", "sources": ["test"]}

    def test_plan_deduplicates_exact_english_and_does_not_copy_original_urls(self):
        plan = module.make_plan({"rows": [
            {"language": "en", "text": "Hello.", "keys": ["original-key"]},
            {"language": "en", "text": "Hello."},
            {"language": "ar", "text": "مرحبا"},
        ]})
        self.assertEqual(len(plan["items"]), 1)
        self.assertNotIn("original-key", json.dumps(plan))
        self.assertEqual(module.payload(plan["items"][0])["model"], "heygen-voice-1-turbo-free")

    def test_promotion_cutoff_blocks_network(self):
        with patch.object(module, "utc_now", return_value=datetime(2026, 12, 1, tzinfo=timezone.utc)), patch.object(module, "build_opener") as network:
            with self.assertRaises(module.StopRun):
                module.request_audio(self.item, "test-credential")
            network.assert_not_called()

    def test_payment_or_capacity_errors_do_not_fallback_or_leak_response(self):
        for code in [401, 402, 403, 404, 429, 500]:
            with self.subTest(code=code), patch.object(module, "check_promotion"), patch.object(module, "build_opener") as opener:
                opener.return_value.open.side_effect = HTTPError(module.API, code, "sensitive-response", {}, None)
                with self.assertRaises(module.StopRun) as error:
                    module.request_audio(self.item, "test-credential")
                self.assertNotIn("sensitive", str(error.exception))
                self.assertEqual(opener.return_value.open.call_count, 1)

    def test_failed_download_saves_render_url_and_resumes_without_regeneration(self):
        with patch.object(module, "request_audio", return_value="https://resource2.heygen.ai/test.wav") as generate, patch.object(module, "download", side_effect=module.StopRun("network")):
            with self.assertRaises(module.StopRun):
                module.process_item(self.item, "test-credential", self.directory)
            with self.assertRaises(module.StopRun):
                module.process_item(self.item, "test-credential", self.directory)
            self.assertEqual(generate.call_count, 1)
        _, receipt = module.paths(self.directory, self.item)
        self.assertEqual(json.loads(receipt.read_text())["status"], "rendered")

    def test_unowned_audio_is_never_overwritten(self):
        audio, _ = module.paths(self.directory, self.item)
        audio.parent.mkdir(parents=True)
        audio.write_bytes(b"existing-recording")
        with patch.object(module, "request_audio") as generate:
            with self.assertRaises(module.StopRun):
                module.process_item(self.item, "test-credential", self.directory)
            generate.assert_not_called()
        self.assertEqual(audio.read_bytes(), b"existing-recording")

    def test_low_disk_space_stops_before_generation(self):
        with patch.object(module.shutil, "disk_usage") as usage, patch.object(module, "request_audio") as generate:
            usage.return_value.free = 100
            with self.assertRaises(module.StopRun):
                module.process_item(self.item, "test-credential", self.directory)
            generate.assert_not_called()

    def test_editorial_hold_prevents_resuming_a_bad_snapshot(self):
        module.save_json(self.directory / "editorial-hold.json", {"reason": "unreviewed templates"})
        with self.assertRaises(module.StopRun):
            module.check_editorial_hold(self.directory)

    def test_valid_completion_is_reused_and_changed_bytes_are_rejected(self):
        def write_wav(url, target):
            with wave.open(str(target), "wb") as audio:
                audio.setparams((1, 2, 8000, 0, "NONE", "not compressed"))
                audio.writeframes(b"".join(struct.pack("<h", int(10000 * math.sin(i * .2))) for i in range(8000)))
        with patch.object(module, "request_audio", return_value="https://resource2.heygen.ai/test.wav") as generate, patch.object(module, "download", side_effect=write_wav):
            self.assertTrue(module.process_item(self.item, "test-credential", self.directory))
            self.assertFalse(module.process_item(self.item, "test-credential", self.directory))
            self.assertEqual(generate.call_count, 1)
            audio, receipt = module.paths(self.directory, self.item)
            record = json.loads(receipt.read_text())
            self.assertNotIn("test-credential", receipt.read_text())
            self.assertEqual(record["status"], "complete")
            data = bytearray(audio.read_bytes())
            data[-2] ^= 1
            audio.write_bytes(data)
            with self.assertRaises(module.StopRun):
                module.process_item(self.item, "test-credential", self.directory)
            self.assertEqual(generate.call_count, 1)

    def test_different_source_snapshot_cannot_replace_frozen_plan(self):
        source = self.directory / "source.json"
        module.save_json(source, {"rows": [{"language": "en", "text": "Hello."}]})
        first = module.prepare(source, self.directory)
        module.save_json(source, {"rows": [{"language": "en", "text": "Changed."}]})
        with self.assertRaises(module.StopRun):
            module.prepare(source, self.directory)
        self.assertEqual(module.load_plan(self.directory), first)

    def test_corrupt_download_is_not_published_or_marked_complete(self):
        def write_invalid(url, target):
            target.write_bytes(b"invalid audio")
        with patch.object(module, "request_audio", return_value="https://resource2.heygen.ai/test.wav"), patch.object(module, "download", side_effect=write_invalid):
            with self.assertRaises(module.StopRun):
                module.process_item(self.item, "test-credential", self.directory)
        audio, receipt = module.paths(self.directory, self.item)
        self.assertFalse(audio.exists())
        self.assertEqual(json.loads(receipt.read_text())["status"], "rendered")

    def test_changed_plan_or_voice_is_rejected(self):
        plan = module.make_plan({"rows": [{"language": "en", "text": "Hello."}]})
        plan["items"][0]["text"] = "Different transcript."
        module.save_json(self.directory / "plan.json", plan)
        with self.assertRaises(module.StopRun):
            module.load_plan(self.directory)
        plan["profile"] = {**module.PROFILE, "model": "paid-model"}
        module.save_json(self.directory / "plan.json", plan)
        with self.assertRaises(module.StopRun):
            module.load_plan(self.directory)

    def test_download_urls_are_restricted(self):
        for url in ["http://resource2.heygen.ai/test", "https://heygen.ai.evil.test/test", "https://localhost/test", "https://resource2.heygen.ai:444/test", "https://user:password@resource2.heygen.ai/test"]:
            with self.subTest(url=url), self.assertRaises(module.StopRun):
                module.allowed_audio_url(url)


if __name__ == "__main__":
    unittest.main()
