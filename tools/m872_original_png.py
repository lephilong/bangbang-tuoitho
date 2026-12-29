"""Losslessly normalize supplied original PNG containers for source verification.

The source descriptor exporter stores the same PNG scanlines with deflate level4.
Validate against known original bytes before using this on other supplied files.
This does not draw, resample, alter pixels, or accept a nonmatching source hash.
"""
from pathlib import Path
import hashlib
import json
import struct
import zlib


def parts(blob):
    assert blob[:8] == b'\x89PNG\r\n\x1a\n'
    offset = 8
    result = []
    while offset < len(blob):
        length, = struct.unpack_from('>I', blob, offset)
        kind = blob[offset + 4:offset + 8]
        data = blob[offset + 8:offset + 8 + length]
        crc, = struct.unpack_from('>I', blob, offset + 8 + length)
        assert zlib.crc32(kind + data) & 0xffffffff == crc
        result.append((kind, data))
        offset += 12 + length
    assert offset == len(blob)
    return result


def chunk(kind, data):
    return (struct.pack('>I', len(data)) + kind + data
            + struct.pack('>I', zlib.crc32(kind + data) & 0xffffffff))


def normalize(blob):
    rows = parts(blob)
    header = next(data for kind, data in rows if kind == b'IHDR')
    # The known source variant is RGBA8, noninterlaced; stop on another format.
    assert header[8:] == bytes([8, 6, 0, 0, 0])
    scanlines = zlib.decompress(b''.join(data for kind, data in rows if kind == b'IDAT'))
    return (b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', header)
            + chunk(b'IDAT', zlib.compress(scanlines, 4)) + chunk(b'IEND', b''))


if __name__ == '__main__':
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument('--original', type=Path, required=True)
    parser.add_argument('--expected-sha256', required=True)
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    original = args.original.read_bytes()
    candidate = normalize(original)
    assert hashlib.sha256(candidate).hexdigest() == args.expected_sha256
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_bytes(candidate)
    print(json.dumps({'source': str(args.original), 'originalSha256': hashlib.sha256(original).hexdigest(),
                      'outputSha256': args.expected_sha256, 'bytes': len(candidate)}))
