import gzip
import io
import unittest
from contextlib import redirect_stderr, redirect_stdout
from unittest.mock import patch
from urllib.error import HTTPError
import zipfile

from scripts.check_finlex import ACT, API, VEHICLES_ACT, compare, fetch, main, source_hashes


XML = f"""<akomaNtoso xmlns="http://docs.oasis-open.org/legaldocml/ns/akn/3.0">
<act><meta><FRBRExpression><FRBRuri value="{ACT}20261079"/></FRBRExpression></meta>
<body><chapter><section><num>5 §</num><subsection><content><p>Reviewed text.</p>
</content></subsection></section></chapter><hcontainer name="attachment"><content>
<p>A9 Epätasainen tie</p><block><img src="media/7186.gif"/></block>
<p>A9</p><p>Sign rule.</p><p>A10 Töyssyjä</p><p>Another sign.</p>
</content></hcontainer></body></act></akomaNtoso>"""


def bundle(xml, images=None):
    data = io.BytesIO()
    with zipfile.ZipFile(data, "w", zipfile.ZIP_DEFLATED) as archive:
        archive.writestr("main.xml", xml)
        for name, image in (images or {}).items():
            archive.writestr("media/" + name, image)
    return data.getvalue()


class FinlexSources(unittest.TestCase):
    def hashes(self, xml=XML, image=b"sample artwork"):
        calls = []

        def get(url, accept):
            calls.append((url, accept))
            return bundle(xml, {"7186.gif": image})

        version, values = source_hashes(["5", "A9"], get)
        self.assertEqual(version, ACT + "20261079")
        self.assertEqual(calls, [(API + ACT + "latest/main.akn", "application/zip")])
        return values

    def test_scopes_changes_to_the_affected_question_and_pins_artwork_to_the_edition(self):
        baseline = self.hashes()
        self.assertEqual(baseline, self.hashes(XML.replace("Reviewed text.", "  Reviewed\n text. ")
                                              .replace("Another sign.", "Unrelated change.")))
        wording = self.hashes(XML.replace("Reviewed text.", "Amended text."))
        register = {"provisions": baseline, "reviews": [{"questions": {"braking": ["5"], "warning": ["A9"]}},
                                                        {"clips": {"wet-road": ["5"], "bump": ["A9"]}},
                                                        {"rules": {"crossings.mist": ["5"], "shared-street.limit": ["A9"]}}]}
        out = io.StringIO()
        with redirect_stdout(out):
            self.assertEqual(compare(register, wording), ["5"])
        self.assertIn("braking", out.getvalue())
        self.assertIn("crossings.mist", out.getvalue())
        self.assertIn("wet-road", out.getvalue())
        self.assertNotIn("bump", out.getvalue())
        self.assertNotIn("shared-street.limit", out.getvalue())
        self.assertNotIn("warning", out.getvalue())
        for new in [self.hashes(image=b"new artwork"), self.hashes(XML.replace("Sign rule.", "Amended sign rule."))]:
            self.assertNotEqual(baseline["A9"], new["A9"])
            self.assertEqual(baseline["5"], new["5"])

    def test_direction_sign_range_tracks_middle_artwork_and_shared_rule(self):
        signs = """<p>F1 First</p><block><img src="media/1.gif"/></block>
        <p>F2 Second</p><block><img src="media/2.gif"/></block>
        <p>F3 Third</p><block><img src="media/3.gif"/></block>
        <p>Merkit F1–F3. Shared rule.</p><p>F4 Other</p>"""
        xml = XML.replace("<p>A9 Epätasainen tie", signs + "<p>A9 Epätasainen tie")
        keys = ["F1", "F2", "F3"]

        def hashes(text, middle=b"second"):
            archive = bundle(text, {"1.gif": b"first", "2.gif": middle, "3.gif": b"third"})
            return source_hashes(keys, lambda url, accept: archive)[1]

        baseline = hashes(xml)
        register = {"provisions": baseline, "reviews": [{"questions": {"diversion": keys}}]}
        for values, expected in [(hashes(xml, b"changed"), "F2"),
                                 (hashes(xml.replace("Shared rule.", "Amended.")), "F3")]:
            out = io.StringIO()
            with redirect_stdout(out):
                self.assertEqual(compare(register, values), [expected])
            self.assertIn("diversion", out.getvalue())

    def test_section_hashes_are_bound_to_the_requested_act(self):
        def get(url, accept):
            self.assertEqual(url, API + VEHICLES_ACT + "latest")
            self.assertEqual(accept, "application/xml")
            return XML.replace(ACT, VEHICLES_ACT).encode()
        version, values = source_hashes(["5"], get, act=VEHICLES_ACT)
        self.assertEqual(version, VEHICLES_ACT + "20261079")
        self.assertEqual(values["5"], self.hashes()["5"])
        with self.assertRaises(ValueError):
            source_hashes(["5"], lambda url, accept: XML.encode(), act=VEHICLES_ACT)

    def test_signal_entries_only_include_the_requested_number_in_annex_two(self):
        signals = """<hcontainer name="attachment"><heading>Liite 2</heading><content>
        <p>1 Kiinteä punainen valo</p><block><img src="media/7186.gif"/></block>
        <p>Red rule.</p><p>2 Kiinteä vihreä valo</p><p>Green rule.</p>
        </content></hcontainer>"""
        xml = XML.replace("</body>", signals + "</body>").replace("<p>A9 Epätasainen tie",
                                                                  "<p>1 Other annex</p><p>A9 Epätasainen tie")
        def fingerprint(text, image=b"red"):
            return source_hashes(["liite2-1"], lambda *_: bundle(text, {"7186.gif": image}))[1]["liite2-1"]
        original = fingerprint(xml)
        self.assertIsNotNone(original)
        self.assertEqual(original, fingerprint(xml.replace("Green rule.", "Updated wording.")))
        self.assertNotEqual(original, fingerprint(xml.replace("Red rule.", "Updated wording.")))
        self.assertNotEqual(original, fingerprint(xml, b"changed artwork"))
        self.assertIsNone(fingerprint(xml.replace("Liite 2", "Liite 9")))

    def test_illustrated_annex_tracks_additions_and_the_order_of_its_text_and_artwork(self):
        annex = """<hcontainer name="attachment"><heading>Liite 3.8</heading><content>
        <p>H1 Direction</p><block><img src="media/1.gif"/></block>
        <p>H2 Target</p><block><img src="media/2.gif"/></block></content></hcontainer>"""
        xml = XML.replace("</body>", annex + "</body>")
        def fingerprint(text):
            pictures = {"1.gif": b"one", "2.gif": b"two", "3.gif": b"three"}
            return source_hashes(["liite3.8"], lambda *_: bundle(text, pictures))[1]["liite3.8"]
        baseline = fingerprint(xml)
        self.assertIsNotNone(baseline)
        self.assertEqual(baseline, fingerprint(xml.replace("Sign rule.", "Other annex amended.")))
        self.assertNotEqual(baseline, fingerprint(xml.replace("H2 Target", "H2 Updated rule")))
        self.assertNotEqual(baseline, fingerprint(xml.replace("<p>H2 Target</p>", "<p>H27 New plate</p><p>H2 Target</p>")))
        self.assertNotEqual(baseline, fingerprint(xml.replace('<block><img src="media/1.gif"/></block>\n        <p>H2 Target</p>',
                                                               '<p>H2 Target</p><block><img src="media/1.gif"/></block>')))
        self.assertNotEqual(baseline, fingerprint(xml.replace("media/2.gif", "media/3.gif")))
        self.assertIsNone(fingerprint(xml.replace("Liite 3.8", "Liite 3.7")))

    def test_numbered_sign_variant_tracks_its_caption_artwork_and_shared_rule(self):
        xml = XML.replace("A9 Epätasainen tie", "A29 Tasoristeys").replace("<p>A9</p>", "<p>A29.1</p><p>A29.2</p>")
        def variant(source, image=b"crossing"):
            return source_hashes(["A29.2"], lambda *_: bundle(source, {"7186.gif": image}))[1]["A29.2"]
        baseline = variant(xml)
        self.assertIsNotNone(baseline)
        self.assertNotEqual(baseline, variant(xml.replace("Sign rule.", "Amended rule.")))
        self.assertNotEqual(baseline, variant(xml, b"new artwork"))
        self.assertEqual(baseline, variant(xml.replace("Another sign.", "Different neighbouring rule.")))
        self.assertIsNone(variant(xml.replace("<p>A29.2</p>", "")))

    def test_flags_a_disappearing_section_and_rejects_wrong_editions_or_unusable_media(self):
        self.assertIsNone(self.hashes(XML.replace("5 §", "6 §"))["5"])
        self.assertIsNone(self.hashes(XML.replace("A9 Epätasainen tie", "A10 Töyssyjä"))["A9"])
        for bad in [XML.replace(ACT + "20261079", ACT), XML.replace("fin@", "swe@"),
                    XML.replace("media/7186.gif", "https://example.org/sign")]:
            with self.assertRaises(ValueError):
                self.hashes(bad)
        def offline(url, accept):
            raise OSError("offline")
        with self.assertRaises(OSError):
            source_hashes(["5"], offline)

    def test_incomplete_or_ambiguous_archives_cannot_pass_as_a_source_change(self):
        duplicate = io.BytesIO()
        with zipfile.ZipFile(duplicate, "w") as archive:
            archive.writestr("main.xml", XML)
            archive.writestr("media/7186.gif", b"first")
            with self.assertWarns(UserWarning):
                archive.writestr("media/7186.gif", b"second")
        for data in (b"not a zip", bundle(XML), duplicate.getvalue()):
            with self.assertRaises(ValueError):
                source_hashes(["5", "A9"], lambda *_: data)


def unavailable(code=429, delay=None):
    headers = {} if delay is None else {"Retry-After": delay}
    return HTTPError(API, code, "Unavailable", headers, None)


@patch("scripts.check_finlex.time.sleep")
@patch("scripts.check_finlex.urllib.request.urlopen")
class FinlexRequests(unittest.TestCase):
    def test_command_distinguishes_changes_from_incomplete_verification(self, open_url, sleep):
        def result(keys, *, act):
            return act + "20261079", dict(keys)

        with patch("scripts.check_finlex.source_hashes", side_effect=result), redirect_stdout(io.StringIO()):
            self.assertEqual(main([]), 0)

        def amended(keys, *, act):
            version, values = result(keys, act=act)
            if act == ACT:
                values["5"] = None
            return version, values

        out = io.StringIO()
        with patch("scripts.check_finlex.source_hashes", side_effect=amended), redirect_stdout(out):
            self.assertEqual(main([]), 1)
        self.assertIn("Review 5:", out.getvalue())
        self.assertIn(VEHICLES_ACT, out.getvalue())

        response = io.BytesIO(gzip.compress(b"partial")[:-5])
        response.headers = {"Content-Encoding": "gzip"}
        open_url.side_effect = [response, unavailable(delay="100")]
        for _ in range(2):
            with redirect_stderr(io.StringIO()) as err:
                self.assertEqual(main([]), 2)
            self.assertIn("Could not verify", err.getvalue())
        sleep.assert_not_called()

    def test_honors_seconds_and_http_date_then_reads_the_same_request(self, open_url, sleep):
        response = io.BytesIO(gzip.compress(b"edition"))
        response.headers = {"Content-Encoding": "gzip"}
        open_url.side_effect = [unavailable(delay="5"), unavailable(503, "Thu, 01 Jan 1970 00:01:00 GMT"), response]
        with patch("scripts.check_finlex.time.time", return_value=51.5), redirect_stderr(io.StringIO()):
            self.assertEqual(fetch(API, "application/zip"), b"edition")
        self.assertEqual([call.args[0] for call in sleep.call_args_list], [5, 9])
        self.assertEqual(open_url.call_count, 3)
        self.assertEqual(len({call.args[0].full_url for call in open_url.call_args_list}), 1)

    def test_repeated_rate_limits_have_a_finite_wait_and_fail_closed(self, open_url, sleep):
        open_url.side_effect = [unavailable(), unavailable(delay="invalid"), unavailable()]
        with self.assertRaises(HTTPError), redirect_stderr(io.StringIO()):
            fetch(API, "application/xml")
        self.assertEqual([call.args[0] for call in sleep.call_args_list], [30, 60])
        self.assertEqual(open_url.call_count, 3)

    def test_never_retries_early_or_retries_a_missing_resource(self, open_url, sleep):
        open_url.side_effect = [unavailable(delay="60"), unavailable(delay="31"), unavailable(404)]
        with self.assertRaisesRegex(OSError, "31 s"), redirect_stderr(io.StringIO()):
            fetch(API, "application/xml")
        with self.assertRaises(HTTPError):
            fetch(API, "application/xml")
        sleep.assert_called_once_with(60)
        self.assertEqual(open_url.call_count, 3)
