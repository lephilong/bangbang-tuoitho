import hashlib
import importlib.util
import json
from pathlib import Path
import struct
import unittest

ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('arena_map_builder',ROOT/'tools/build_arena_event_maps.py')
builder=importlib.util.module_from_spec(spec);spec.loader.exec_module(builder)

class ArenaMapSourceTests(unittest.TestCase):
    def test_complete_original_maps_have_distinct_spawn_and_path_records(self):
        for ident,npcs in ((80,168),(81,120)):
            raw=(ROOT/f'docs/evidence/arena_maps/data{ident}.map').read_bytes()
            parsed=builder.parse_map(raw)
            self.assertEqual(len(parsed['chunks'][2]),npcs)
            self.assertTrue(parsed['chunks'][9]['creates'])
            self.assertEqual(len(set(tuple(r[1:]) for r in parsed['chunks'][3])),len(parsed['chunks'][3]))
        server=json.loads((ROOT/'server/arena_event_maps.json').read_text())['80']
        self.assertEqual(server['sourceSha256'],hashlib.sha256((ROOT/'docs/evidence/arena_maps/data80.map').read_bytes()).hexdigest())

    def test_truncation_trailing_bytes_and_unknown_version_fail_closed(self):
        raw=(ROOT/'docs/evidence/arena_maps/data80.map').read_bytes()
        for data in (raw[:12],raw[:-1],raw+b'junk',struct.pack('<i',1007)+raw[4:]):
            with self.assertRaises(ValueError):builder.parse_map(data)
