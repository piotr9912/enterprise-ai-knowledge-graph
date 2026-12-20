import json
from unittest import IsolatedAsyncioTestCase
from unittest.mock import patch

import httpx

from nexus.api import app, draft
from nexus.graph import ROOT, build, demo, findings, investigate


class Tests(IsolatedAsyncioTestCase):
    def setUp(self):
        self.g = demo()
        self.raw = json.loads((ROOT / "data/case.json").read_text(encoding="utf-8"))

    def test_control(self):
        shared, balances = findings(self.g)
        self.assertEqual(
            shared,
            [
                {
                    "id": "ACC-77",
                    "companies": ["C-01", "C-02"],
                    "totals": {"PLN": 2091000},
                }
            ],
        )
        self.assertEqual(
            balances, [{"id": "FV-408", "diff": 184000, "currency": "PLN"}]
        )
        self.assertEqual(len(investigate(self.g, "shared")["evidence"]), 6)

    def test_paths(self):
        self.assertEqual(
            len(investigate(self.g, "path", "C-02", "C-01")["evidence"]), 6
        )
        self.assertEqual(investigate(self.g, "path", "P-01", "P-03")["evidence"], [])
        with self.assertRaises(ValueError):
            investigate(self.g, "path", "P-01", "P-01")

    def test_lineage(self):
        r = investigate(self.g, "trace", "FV-315")
        self.assertEqual(
            [x["ref"] for x in r["evidence"]], ["E02", "E05", "E08", "E11"]
        )
        self.assertNotIn("Lumen Studio", str(r))

    def test_currency(self):
        for d in self.raw["nodes"]:
            if d["id"] in {"FV-204", "TX-101"}:
                d["currency"] = "EUR"
        self.assertEqual(
            findings(build(self.raw))[0][0]["totals"], {"EUR": 1476000, "PLN": 615000}
        )

    def test_reject_duplicate(self):
        self.raw["edges"].append(self.raw["edges"][0])
        with self.assertRaises(ValueError):
            build(self.raw)

    def test_invalid_currency(self):
        self.raw["nodes"][6]["currency"] = "USD"
        with self.assertRaises(ValueError):
            build(self.raw)

    def test_missing_node(self):
        self.raw["edges"][0]["src"] = "BAD"
        with self.assertRaises(ValueError):
            build(self.raw)

    def test_split_payments(self):
        self.raw["nodes"].append(
            {
                "id": "TX-104",
                "type": "payment",
                "name": "Druga wpłata",
                "cents": 184000,
                "currency": "PLN",
            }
        )
        self.raw["edges"].extend(
            [
                {"src": "FV-408", "dst": "TX-104", "kind": "paid_by", "source": "R4"},
                {"src": "TX-104", "dst": "ACC-89", "kind": "credited", "source": "W4"},
            ]
        )
        shared, balances = findings(build(self.raw))
        self.assertEqual(balances, [])
        self.assertEqual(len(shared), 1)
        self.raw["nodes"][-1]["cents"] += 1
        self.assertEqual(findings(build(self.raw))[1][0]["diff"], -1)

    def test_question(self):
        r = investigate(self.g, "question", question="Co łączy Anna Lis i Jan Maj?")
        self.assertEqual(len(r["evidence"]), 8)
        self.assertEqual(
            investigate(self.g, "question", question="Gdzie jest niedopłata?")["mode"],
            "balances",
        )
        with self.assertRaises(ValueError):
            investigate(self.g, "question", question="Pogoda?")

    def test_citations(self):
        r = investigate(self.g, "shared")
        with patch("nexus.api.httpx.Client") as c:
            response = c.return_value.__enter__.return_value.post.return_value
            response.json.return_value = {"message": {"content": "Test [E04]"}}
            self.assertEqual(draft(r, ""), "Test [E04]")
            response.json.return_value = {"message": {"content": "Test [E01]"}}
            self.assertNotIn("Test", draft(r, ""))

    async def test_api(self):
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app), base_url="http://localhost"
        ) as client:
            self.assertEqual((await client.post("/query", json={})).status_code, 403)
            client.headers["x-nexus"] = "1"
            self.assertEqual(
                (await client.post("/query", json={"case": {}})).status_code, 422
            )
            data = (await client.post("/query", json={"case": self.raw})).json()
            self.assertEqual(len(data["graph"]["nodes"]), 14)
            self.assertIsNone(data["draft"])
