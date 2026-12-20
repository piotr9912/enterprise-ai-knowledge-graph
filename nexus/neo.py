"""Publish an isolated, reproducible snapshot to a dedicated local Neo4j demo database."""

import hashlib
import json
import os

from neo4j import GraphDatabase

from .graph import demo, edges, findings

SHARED = """
MATCH (c:Nexus23 {snapshot:$key, type:'company'})-[:FACT {kind:'issued'}]->(i:Nexus23)
      -[:FACT {kind:'paid_by'}]->(p:Nexus23)-[:FACT {kind:'credited'}]->(a:Nexus23)
WITH a, collect(DISTINCT c.id) AS companies
WHERE size(companies)>1
RETURN a.id AS account, companies
"""


def publish(tx, key, nodes, links):
    tx.run(
        """UNWIND $nodes AS n MERGE (a:Nexus23 {snapshot:$key,id:n.id})
              SET a += n""",
        key=key,
        nodes=nodes,
    ).consume()
    tx.run(
        """UNWIND $links AS e MATCH (a:Nexus23 {snapshot:$key,id:e.src}),(b:Nexus23 {snapshot:$key,id:e.dst})
              MERGE (a)-[r:FACT {ref:e.ref}]->(b) SET r += e""",
        key=key,
        links=links,
    ).consume()
    rows = tx.run(SHARED, key=key)
    return {r["account"]: sorted(r["companies"]) for r in rows}


def main():
    g = demo()
    nodes = list(g.nodes.values())
    links = edges(g)
    key = hashlib.sha256(
        json.dumps([nodes, links], sort_keys=True).encode()
    ).hexdigest()
    expected = {row["id"]: row["companies"] for row in findings(g)[0]}
    with (
        GraphDatabase.driver(
            "bolt://127.0.0.1:7687", auth=("neo4j", os.environ["NEO4J_PASSWORD"])
        ) as driver,
        driver.session(database="neo4j") as s,
    ):
        for _ in range(2):
            actual = s.execute_write(publish, key, nodes, links)
            if actual != expected:
                raise RuntimeError("Graph results disagree")
        counts = s.run(
            """MATCH (a:Nexus23 {snapshot:$key}) OPTIONAL MATCH (a)-[r:FACT]->()
            RETURN count(DISTINCT a) AS n,count(r) AS e""",
            key=key,
        ).single()
        if (counts["n"], counts["e"]) != (len(nodes), len(links)):
            raise RuntimeError("Replay counts disagree")
        print("Neo4j verified", key, actual)


if __name__ == "__main__":
    main()
