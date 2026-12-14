import errno
from pathlib import Path
import socket
import sys
import unittest
from unittest.mock import MagicMock, patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'server'))
import sixcube_server as server


class SocketDisconnectTests(unittest.TestCase):
    def run_handler(self, error, *, receiving=False):
        conn = MagicMock(spec=socket.socket)
        if receiving:
            conn.recv.side_effect = error
        else:
            conn.sendall.side_effect = error
        with patch.object(server.select, 'select', return_value=([], [], [])), patch.object(server, '_record_error') as record:
            server._client_handler(conn, ('127.0.0.1', 12345))
        conn.close.assert_called_once()
        return record

    def test_peer_close_while_sending_is_clean_disconnect(self):
        for error in (BrokenPipeError(errno.EPIPE, 'peer closed'), ConnectionResetError(errno.ECONNRESET, 'peer reset'), ConnectionAbortedError(errno.ECONNABORTED, 'aborted')):
            with self.subTest(error=type(error).__name__):
                self.run_handler(error).assert_not_called()

    def test_peer_reset_while_receiving_is_clean_disconnect(self):
        self.run_handler(ConnectionResetError(errno.ECONNRESET, 'peer reset'), receiving=True).assert_not_called()

    def test_other_socket_errors_are_still_reported(self):
        error = OSError(errno.EIO, 'unexpected IO failure')
        record = self.run_handler(error)
        self.assertEqual(record.call_count, 1)
        self.assertIs(record.call_args.args[2], error)

    def test_game_errors_are_still_reported(self):
        error = ValueError('invalid state')
        record = self.run_handler(error)
        self.assertEqual(record.call_count, 1)
        self.assertIs(record.call_args.args[2], error)

    def test_duplicate_login_sends_native_explanation_without_server_error(self):
        import struct
        error=server.characters.CharacterAlreadyOnlineError('Nhân vật đang mở ở phiên khác. Hãy đóng phiên cũ trước.')
        conn=MagicMock(spec=socket.socket);conn.recv.side_effect=error
        with patch.object(server.select,'select',return_value=([],[],[])),patch.object(server,'_record_error') as record:
            server._client_handler(conn,('127.0.0.1',12345))
        record.assert_not_called()
        replies=[call.args[0] for call in conn.sendall.call_args_list]
        tips=[frame for frame in replies if len(frame)>=8 and struct.unpack_from('<H',frame,2)[0]==1501]
        self.assertEqual(len(tips),1)
        self.assertEqual(struct.unpack_from('<I',tips[0],8)[0],54)
        self.assertIn(str(error).encode(),tips[0]);conn.close.assert_called_once()
