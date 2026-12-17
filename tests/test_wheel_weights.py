from copy import deepcopy
from unittest.mock import patch
from test_netzone_meta import MetaFixture
import netzone_events as events


class WheelWeightTests(MetaFixture):
    def test_draw_uses_published_weights_and_skips_zero_slots(self):
        source=deepcopy(events.catalog())
        for row in source['prizes']:row['weight']=0
        source['prizes'][3]['weight']=7
        self.grant(events.TICKET,1)
        with patch.object(events,'catalog',return_value=source),patch.object(events.secrets,'randbelow',return_value=0) as rng:
            result=self.act('spin',count=1)
        self.assertEqual(result['receipt']['awards'][0]['slot'],3)
        rng.assert_called_once_with(7)
        self.assertEqual(self.count(events.VP),5)

    def test_invalid_weight_does_not_consume_ticket_or_fund(self):
        source=deepcopy(events.catalog());source['prizes'][0]['weight']=-1
        self.grant(events.TICKET,1)
        with patch.object(events,'catalog',return_value=source),patch.object(events.secrets,'randbelow',return_value=0) as rng:
            with self.assertRaises(ValueError):self.act('spin',count=1)
        self.assertEqual(self.count(events.TICKET),1)
        self.assertEqual(self.receipts(),0)
        rng.assert_not_called()
