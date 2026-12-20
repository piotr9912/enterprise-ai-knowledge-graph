# Nexus | Enterprise AI Knowledge Graph

A local investigation workspace for financial operations. Follow payments from invoice to receiving account, compare suppliers and inspect the records behind each relationship. The sample is synthetic and the interface is in Polish.

[Windows guide in Polish](START_PL.md) · [Example graph](data/case.json)

## Quick start

On Windows with the Python launcher, double-click **start_windows.bat**. Alternatively use Python 3.12–3.14 with a virtual environment at the project root.

```sh
python -m pip install -r requirements.txt
python -m nexus
```

Open the loopback address printed in the terminal if needed. Stop with Ctrl+C. The initial package installation needs internet access. The dashboard uses NetworkX in memory. Both Neo4j and Ollama are optional.

## Demo investigation

The graph has 14 entities and 12 source relationships.

| Action | Expected evidence |
| --- | --- |
| Open **Wspólne rachunki** | Lumen Studio and Delta Office have payments to ACC-77. PLN 14,760 plus PLN 6,150 equals PLN 20,910. |
| Select **Różnice płatności** | FV-408 has a PLN 1,840 shortfall. Its total is PLN 9,840 and TX-103 accounts for PLN 8,000. |
| Select **Znajdź ścieżkę** | The shortest connection between the first two suppliers uses six edges through ACC-77. |
| Select **Zapytaj graf** and ask “Co łączy Anna Lis i Jan Maj?” | Eight relationships connect their records. |
| Click FV-315 | Four relationships show upstream and downstream lineage. |

Hover over an evidence row to highlight its edge. A shared account is a review signal only. Check beneficiary records before drawing conclusions. A shortfall is an arithmetic difference in the supplied records. No due date or delinquency is inferred.

## Data contract

Use **Pobierz przykład** for a JSON template. The browser accepts files up to 150 KB. Each import replaces the active graph after validation. The session resets on reload. **Eksportuj raport** saves the full graph, query, evidence and optional draft as JSON. Use the original input format for reimport.

- Supply up to 60 nodes and 100 edges. Use unique uppercase alphanumeric IDs with optional hyphens. Each edge has src, dst, kind and a source record label.
- Allowed sequence is person → represents → company → issued → invoice → paid_by → payment → credited → account. Every invoice needs exactly one issuer. Every payment belongs to one invoice and one account. Split payments are allowed.
- Invoices and payments require positive integer cents and one of PLN, EUR, USD or GBP. Amounts are grouped by currency. Payments cannot cross currencies within an invoice.
- Shortest path search can traverse a fact backwards. Original arrow directions remain visible. Trace mode follows ancestors and descendants. Evidence references are assigned by edge order and are local to a dataset.

## GraphRAG

A deterministic Polish router matches names, IDs and a small set of question patterns. Two matched entities request a path. Explicit buttons work independently of the router. NetworkX retrieves a subgraph. Python computes the amounts before generation.

With [Ollama](https://ollama.com/download/windows) running, install the model with **ollama pull qwen2.5:3b**. Enable AI and repeat the query. The local chat endpoint receives the question, findings and up to 16 selected facts with source labels. Drafts must cite at least one valid evidence ID. This check cannot establish entailment or truth. Source labels are supplied by the input author. No original documents are fetched or authenticated.

## Optional Neo4j integration

Use Docker Compose with a fresh dedicated demo instance. Set NEO4J_PASSWORD to a disposable alphanumeric password of at least 12 characters in your shell. Run the following in the same shell and active virtual environment.

```sh
docker compose up -d --wait --wait-timeout 220
python -m nexus.neo
```

The Python adapter imports the bundled sample twice with MERGE, compares node and edge counts and reconciles a Cypher shared-account query against NetworkX. It uses a snapshot identifier and the Nexus23 label. Browser uploads are not sent to Neo4j. Visit http://127.0.0.1:7474 and use the neo4j account to explore the demo.

```cypher
MATCH path = (c:Nexus23 {type:'company'})-[:FACT*3]->(a:Nexus23 {type:'account'})
RETURN path
```

Stop the disposable instance with **docker compose down**. Use only a dedicated test database.

## Verification and limits

- **python -m unittest -v** runs the offline suite with simulated model responses.
- **python -m tests.live** runs an optional local model smoke test. Inspect the cited evidence manually.
- GitHub Actions defines Ubuntu and Windows unit jobs plus a Neo4j integration job.

Single-user, loopback-only portfolio demo. No authentication, access controls by record, persistent case history or independent verification of identities. Use trusted fictional records only. Downloaded reports contain the entire input graph, including entities outside the selected path.
