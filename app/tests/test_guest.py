from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import patch

from research.android import guest


class GuestTest(TestCase):
    def setUp(self):
        guest.BASE.mkdir(exist_ok=True)
        temp = TemporaryDirectory(dir=guest.BASE)
        self.addCleanup(temp.cleanup)
        self.work = Path(temp.name)

    def test_offline_launch(self):
        folder = guest.session("pixel")
        cmd = guest.qemu(folder, Path(".local/live"), "small", 160)
        self.assertEqual(cmd[cmd.index("-nic")+1], "none")
        self.assertIn("DPI=160", cmd[cmd.index("-append")+1])
        self.assertIn("virtio-vga,xres=360,yres=640", cmd)
        self.assertIn("virtio-multitouch-pci", cmd)
        self.assertIn("unix:.local/guest/pixel/qmp,server=on,wait=off", cmd)
        disks = [cmd[i+1] for i, v in enumerate(cmd) if v == "-drive"]
        self.assertEqual(len(disks), 2)
        self.assertTrue(all("readonly=on" in disk for disk in disks))
        self.assertIn("file=fat:.local/guest/pixel/apps,", disks[1])
        self.assertNotIn("-netdev", cmd)

    def test_landscape_touches_match_the_display(self):
        cmd = guest.qemu(guest.session("land"), Path(".local/live"), "side", 160, ps2=False)
        self.assertIn("virtio-vga,xres=640,yres=360", cmd)
        self.assertIn("video=Virtual-1:640x360@60", cmd[cmd.index("-append") + 1])
        with patch.object(guest.time, "sleep"):
            calls = []
            guest.touch(lambda *a, **kw: calls.append(kw["events"]), guest.SIZES["side"], [639, 359])
            self.assertTrue(calls)
            for position in ([640, 12], [37, 360], [32, 400]):
                with self.assertRaises(ValueError):
                    guest.touch(lambda *a, **kw: self.fail("invalid tap"), guest.SIZES["side"], position)

    def test_ps2_is_optional_and_usb_stays_available(self):
        args = guest.session("keys"), Path(".local/live"), "small", 160
        standard = guest.qemu(*args)
        touch = guest.qemu(*args, ps2=False)
        idx = standard.index("-machine") + 1
        self.assertNotIn("i8042", standard[idx])
        self.assertEqual(touch[idx], standard[idx] + ",i8042=off")
        self.assertIn("usb-kbd", touch)
        self.assertEqual(standard[:idx] + standard[idx+1:], touch[:idx] + touch[idx+1:])

    def test_verify_all_inputs(self):
        with patch.dict(guest.MEDIA, clear=True):
            for name in ("image.iso", "kernel", "initrd"):
                (self.work / name).write_text(name)
                guest.MEDIA[name] = guest.digest(self.work / name)
            self.assertEqual(guest.verify(self.work), self.work.relative_to(guest.ROOT))
            (self.work / "kernel").write_bytes(b"changed")
            with self.assertRaises(ValueError):
                guest.verify(self.work)

    def test_no_overwrite_or_link(self):
        for value in ("../foo", ".", "/tmp", "one,p", "one/two", "one\n", ""):
            with self.assertRaises(ValueError):
                guest.session(value)
        (self.work / "image.png").write_bytes(b"original")
        (self.work / "other.png").symlink_to(self.work / "missing.png")
        for name in ("image", "other", "../test"):
            with self.assertRaises(ValueError):
                guest.capture(self.fail, self.work, name)

    @patch.object(guest.time, "sleep")
    def test_tap_drag_and_release(self, _):
        calls = []

        def send(op, **values):
            self.assertEqual(op, "input-send-event")
            calls.append([row["data"] for row in values["events"]])

        size = (360, 640)
        guest.touch(send, size, [0, 639])
        self.assertEqual(len(calls), 2)
        self.assertEqual([p["value"] for p in calls[0][2:]], [46, 32741])
        self.assertEqual(calls[1][0]["tracking-id"], -1)
        self.assertFalse(calls[1][-1]["down"])
        calls.clear()
        guest.touch(send, size, [180, 500, 180, 25])
        self.assertEqual(len(calls), 22)
        self.assertTrue(all(c[0]["type"] == "update" for c in calls[1:-1]))
        for points in ([0, 640], [-1, 2], [1, 2, 360, 3], [0, 1, 2]):
            with self.assertRaises(ValueError):
                guest.touch(self.fail, size, points)

    @patch.object(guest.time, "sleep")
    def test_release_when_drag_is_interrupted(self, _):
        sequence = []

        def fail_update(op, events):
            sequence.extend(event["data"].get("type") for event in events)
            if sequence[-3] == "update":
                raise RuntimeError("injected")

        with self.assertRaisesRegex(RuntimeError, "injected"):
            guest.touch(fail_update, (360, 640), [24, 32, 320, 290])
        self.assertIn("end", sequence)
        sequence.clear()

        def fail_capture():
            self.assertIn("begin", sequence)
            self.assertNotIn("end", sequence)
            raise RuntimeError("shot")

        with self.assertRaisesRegex(RuntimeError, "shot"):
            guest.touch(fail_update, (360, 640), [52, 304], while_down=fail_capture)
        self.assertIn("end", sequence)
