import importlib.util
import json
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('event_constants_builder', ROOT/'tools/build_event_constants.py')
builder = importlib.util.module_from_spec(spec)
spec.loader.exec_module(builder)


class EventSourceConstantsTests(unittest.TestCase):
    def source(self):
        return json.loads(builder.SOURCE.read_text(encoding='utf-8'))

    def test_checked_in_runtime_is_built_from_all_four_source_rows(self):
        self.assertEqual(builder.build(self.source()), builder.OUTPUT.read_text(encoding='utf-8'))

    def test_constant_parser_never_executes_expressions_or_duplicate_assignments(self):
        for script in ('VAL1=1+2', 'VAL1=eval(1)', 'VAL1=100;VAL1=200',
                       'VAL1=-100', 'VAL1=0', 'VAL1=2147483648', 'VAL1=1;EXTRA=2',
                       'VAL1=100;;', '', None):
            with self.subTest(script=script), self.assertRaises(ValueError):
                builder.assignments(script, {'VAL1'})
        self.assertEqual(builder.assignments(' VAL1 = 100; ', {'VAL1'}), {'VAL1':100})

    def test_missing_or_duplicate_math_rows_do_not_generate_defaults(self):
        for duplicate in (False, True):
            source = self.source()
            if duplicate:source['mathScripts'].append(source['mathScripts'][0])
            else:source['mathScripts'].pop()
            with self.assertRaises(ValueError):builder.build(source)

    def test_guaranteed_package_must_reference_each_formula_box(self):
        source = self.source()
        package = next(r for r in source['items'] if r['nItemId']=='3206016')
        package['iReuseA']='99999'
        with self.assertRaises(ValueError):builder.build(source)


if __name__=='__main__':unittest.main()
