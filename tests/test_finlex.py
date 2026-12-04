import io
import unittest
from contextlib import redirect_stdout

from scripts.check_finlex import ACT, API, VEHICLES_ACT, compare, source_hashes


XML = f"""<akomaNtoso xmlns="http://docs.oasis-open.org/legaldocml/ns/akn/3.0">
<act><meta><FRBRExpression><FRBRuri value="{ACT}20261079"/></FRBRExpression></meta>
<body><chapter><section><num>5 §</num><subsection><content><p>Reviewed text.</p>
</content></subsection></section></chapter><hcontainer name="attachment"><content>
<p>A9 Epätasainen tie</p><block><img src="media/7186.gif"/></block>
<p>A9</p><p>Sign rule.</p><p>A10 Töyssyjä</p><p>Another sign.</p>
</content></hcontainer></body></act></akomaNtoso>"""


class FinlexSources(unittest.TestCase):
    def hashes(self, xml=XML, image=b"sample artwork"):
        def get(url, accept):
            if accept == "application/xml":
                self.assertEqual(url, API + ACT + "latest")
                return xml.encode()
            self.assertEqual(url, API + ACT + "20261079/media/7186.gif")
            return image
        return source_hashes(["5", "A9"], get)[1]

    def test_scopes_changes_to_the_affected_question_and_pins_artwork_to_the_edition(self):
        baseline = self.hashes()
        self.assertEqual(baseline, self.hashes(XML.replace("Reviewed text.", "  Reviewed\n text. ")
                                              .replace("Another sign.", "Unrelated change.")))
        wording = self.hashes(XML.replace("Reviewed text.", "Amended text."))
        register = {"provisions": baseline, "reviews": [{"questions": {"braking": ["5"], "warning": ["A9"]}},
                                                        {"rules": {"crossings.mist": ["5"], "shared-street.limit": ["A9"]}}]}
        out = io.StringIO()
        with redirect_stdout(out):
            self.assertEqual(compare(register, wording), ["5"])
        self.assertIn("braking", out.getvalue())
        self.assertIn("crossings.mist", out.getvalue())
        self.assertNotIn("shared-street.limit", out.getvalue())
        self.assertNotIn("warning", out.getvalue())
        for new in [self.hashes(image=b"new artwork"), self.hashes(XML.replace("Sign rule.", "Amended sign rule."))]:
            self.assertNotEqual(baseline["A9"], new["A9"])
            self.assertEqual(baseline["5"], new["5"])

    def test_section_hashes_are_bound_to_the_requested_act(self):
        def get(url, accept):
            self.assertEqual(url, API + VEHICLES_ACT + "latest")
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
            return source_hashes(["liite2-1"], lambda url, accept: text.encode() if accept == "application/xml" else image)[1]["liite2-1"]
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
            return source_hashes(["liite3.8"], lambda url, accept: text.encode() if accept == "application/xml"
                                 else url.rsplit("/", 1)[1].encode())[1]["liite3.8"]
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
            return source_hashes(["A29.2"], lambda url, accept: source.encode() if accept == "application/xml" else image)[1]["A29.2"]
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
