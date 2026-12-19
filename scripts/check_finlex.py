"""Check the Finnish provisions used by reviewed theory questions and driving rules against Finlex."""
import argparse
from email.utils import parsedate_to_datetime
import gzip
import hashlib
import http.client
import io
import json
import math
from pathlib import Path
import re
import sys
import time
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
import zipfile
import zlib

REGISTER = Path(__file__).resolve().parents[1] / "src/content/finlex-reviews.json"
API = "https://opendata.finlex.fi/finlex/avoindata/v1"
ACT = "/akn/fi/act/statute-consolidated/2018/729/fin@"
VEHICLES_ACT = "/akn/fi/act/statute-consolidated/2021/82/fin@"
NS = "{http://docs.oasis-open.org/legaldocml/ns/akn/3.0}"
RETRY_DELAYS = (30, 60)


def retry_delay(header, fallback):
    if not header:
        return fallback
    header = header.strip()
    if re.fullmatch(r"[0-9]+", header):
        return int(header)
    try:
        deadline = parsedate_to_datetime(header)
        if deadline.tzinfo is not None:
            return max(0, math.ceil(deadline.timestamp() - time.time()))
    except (ValueError, OverflowError, TypeError):
        pass
    return fallback


def fetch(url, accept):
    request = urllib.request.Request(url, headers={
        "Accept": accept,
        "Accept-Encoding": "gzip",
        "User-Agent": "Ajovuoro-source-check/1.0 (+https://github.com/OJ-85/driving-school)",
    })
    remaining = sum(RETRY_DELAYS)
    for attempt in range(len(RETRY_DELAYS) + 1):
        try:
            with urllib.request.urlopen(request, timeout=40) as response:
                data = response.read()
                return gzip.decompress(data) if response.headers.get("Content-Encoding") == "gzip" else data
        except urllib.error.HTTPError as error:
            error.close()
            if error.code not in (429, 503) or attempt == len(RETRY_DELAYS):
                raise
            delay = retry_delay(error.headers.get("Retry-After"), RETRY_DELAYS[attempt])
            if delay > remaining:
                raise OSError(f"Finlex HTTP {error.code} requests a wait of {delay} s. Try again later.") from error
            print(f"Finlex HTTP {error.code}. Retrying in {delay} s.", file=sys.stderr)
            time.sleep(delay)
            remaining -= delay


def digest(data):
    return hashlib.sha256(data).hexdigest()


def wording(element):
    return " ".join(" ".join(element.itertext()).split())


def image_hash(img, key, archive):
    path = img.get("src", "")
    if not re.fullmatch(r"media/[A-Za-z0-9_.-]+", path):
        raise ValueError(f"Unexpected Finlex media path for {key}")
    picture = archive.read(path)
    if not picture:
        raise ValueError(f"Empty Finlex image for {key}")
    return digest(picture)


def source_hashes(references, download=fetch, *, act=ACT):
    references = tuple(references)
    url = API + act + "latest"
    if all(key.isdigit() for key in references):
        return fingerprints(references, act, download(url, "application/xml"))

    # Finlex bundles main.xml with its own artwork. Read only the referenced
    # members in memory so a check cannot mix editions or fan out on a 429.
    bundle = download(url + "/main.akn", "application/zip")
    try:
        with zipfile.ZipFile(io.BytesIO(bundle)) as archive:
            names = archive.namelist()
            if len(names) != len(set(names)):
                raise ValueError(f"Duplicate files in Finlex edition for {act}")
            return fingerprints(references, act, archive.read("main.xml"), archive)
    except (zipfile.BadZipFile, KeyError, RuntimeError) as error:
        raise ValueError(f"Cannot read Finlex edition for {act}: {error}") from error


def fingerprints(references, act, xml, archive=None):
    root = ET.fromstring(xml)
    uri = root.find(f".//{NS}FRBRExpression/{NS}FRBRuri")
    if uri is None or not re.fullmatch(re.escape(act) + r"[0-9]+", uri.get("value", "")):
        raise ValueError(f"Finlex did not return a versioned consolidation for {act}")
    version = uri.attrib["value"]
    sections = root.findall(f".//{NS}body//{NS}section")
    attachments = root.findall(f".//{NS}hcontainer[@name='attachment']")
    annexes = [content for item in attachments for content in item.findall(NS + "content")]
    signals = [content for item in attachments if item.findtext(NS + "heading") == "Liite 2"
               for content in item.findall(NS + "content")]
    values = {}
    for key in references:
        if key.isdigit():
            matches = [s for s in sections if s.findtext(NS + "num") == key + " §"]
            if not matches:
                values[key] = None
                continue
            if len(matches) != 1:
                raise ValueError(f"Ambiguous section {key} §")
            parts = [wording(matches[0])]
        elif re.fullmatch(r"liite3\.\d+", key):
            heading = "Liite " + key.removeprefix("liite")
            matches = [item for item in attachments if item.findtext(NS + "heading") == heading]
            if not matches:
                values[key] = None
                continue
            if len(matches) != 1 or matches[0].find(".//" + NS + "img") is None:
                raise ValueError(f"Missing or ambiguous illustrated annex {key}")
            parts = []
            for content in matches[0].findall(NS + "content"):
                for child in content:
                    if wording(child):
                        parts.append(wording(child))
                    parts.extend(image_hash(img, key, archive) for img in child.iter(NS + "img"))
        else:
            # Signal numbers repeat in other annexes. Restrict them to the traffic-light annex.
            signal = re.fullmatch(r"liite2-([0-9]+)", key)
            label_key = signal.group(1) if signal else key
            next_entry = r"^[0-9]+\s+\S" if signal else r"^(?:[A-Z][0-9]+(?:\.[0-9]+)?\s+\S|Liite\s+\d)"
            entries = []
            for annex in signals if signal else annexes:
                children = list(annex)
                for i, child in enumerate(children):
                    if child.tag != NS + "p":
                        continue
                    title = wording(child)
                    named = title.startswith(label_key + " ")
                    # Variants such as A29.2 have a caption under a shared heading and rule.
                    family = not signal and "." in key and title.startswith(key.split(".")[0] + " ")
                    if not (named or family):
                        continue
                    entry = [child]
                    for item in children[i+1:]:
                        label = wording(item)
                        if re.match(next_entry, label):
                            break
                        entry.append(item)
                    if named or any(item.tag == NS + "p" and wording(item) == key for item in entry):
                        entries.append(entry)
            if not entries:
                values[key] = None
                continue
            if len(entries) != 1:
                raise ValueError(f"Ambiguous annex entry {key}")
            parts = [wording(item) for item in entries[0] if wording(item)]
            pictures = [img for item in entries[0] for img in item.iter(NS + "img")]
            if not pictures:
                raise ValueError(f"Missing official artwork for {key}")
            parts.extend(image_hash(img, key, archive) for img in pictures)
        values[key] = digest("\n".join(parts).encode("utf-8"))
    return version, values


def compare(register, actual):
    changed = [key for key, expected in register["provisions"].items() if actual[key] != expected]
    for key in changed:
        affected = [item for review in register["reviews"] for kind in ("questions", "rules", "signGroups", "clips")
                    for item, refs in review.get(kind, {}).items() if key in refs]
        status = "Current SHA-256: " + actual[key] if actual[key] else "Provision missing from this edition"
        print(f"Review {key}: {', '.join(affected)}\n  {status}")
    return changed


def check(print_hashes):
    register = json.loads(REGISTER.read_text(encoding="utf-8"))
    changed = False
    for act, reviewed in ((ACT, register), (VEHICLES_ACT, register["vehiclesAct"])):
        version, actual = source_hashes(reviewed["provisions"], act=act)
        print("Finlex:", version)
        if print_hashes:
            print(json.dumps(actual, indent=2))
        if compare(reviewed, actual):
            changed = True
        else:
            print(f"All {len(actual)} tracked provisions match the reviewed sources.")
    return int(changed)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--print-hashes", action="store_true", help="Print source fingerprints for manual review")
    args = parser.parse_args(argv)
    try:
        return check(args.print_hashes)
    except (OSError, ValueError, ET.ParseError, EOFError, http.client.HTTPException, zlib.error) as error:
        print(f"Could not verify the Finlex source: {error}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())
