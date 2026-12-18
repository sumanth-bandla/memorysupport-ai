"""
SQLite metadata store for MemorySupport.

Stores customer profiles, pre-seeded ticket history, and structured memory
summaries so the Live Memory Panel can render clean, real-time sections
alongside raw Hindsight-retrieved memories.
"""

import json
import os
import sqlite3
from contextlib import contextmanager
from typing import Any, Dict, Generator, List, Optional

DATABASE_PATH = os.getenv("DATABASE_PATH", "./memorysupport.db")


@contextmanager
def get_db() -> Generator[sqlite3.Connection, None, None]:
    conn = sqlite3.connect(DATABASE_PATH)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def init_db() -> None:
    """Create tables if they do not exist."""
    with get_db() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS customers (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                email TEXT NOT NULL,
                company TEXT NOT NULL,
                plan_tier TEXT NOT NULL,
                product_type TEXT NOT NULL,
                environment_details TEXT NOT NULL,
                sentiment TEXT NOT NULL DEFAULT 'Neutral'
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS tickets (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                customer_id TEXT NOT NULL,
                date TEXT NOT NULL,
                issue_description TEXT NOT NULL,
                resolution TEXT NOT NULL,
                agent_notes TEXT NOT NULL,
                FOREIGN KEY (customer_id) REFERENCES customers(id)
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS memory_facts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                customer_id TEXT NOT NULL,
                category TEXT NOT NULL,
                fact TEXT NOT NULL,
                source TEXT NOT NULL DEFAULT 'conversation',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (customer_id) REFERENCES customers(id)
            )
            """
        )


def upsert_customer(customer: Dict[str, Any]) -> None:
    with get_db() as conn:
        conn.execute(
            """
            INSERT INTO customers (id, name, email, company, plan_tier, product_type, environment_details, sentiment)
            VALUES (:id, :name, :email, :company, :plan_tier, :product_type, :environment_details, :sentiment)
            ON CONFLICT(id) DO UPDATE SET
                name = excluded.name,
                email = excluded.email,
                company = excluded.company,
                plan_tier = excluded.plan_tier,
                product_type = excluded.product_type,
                environment_details = excluded.environment_details,
                sentiment = excluded.sentiment
            """,
            customer,
        )


def clear_customer_tickets_and_facts(customer_id: str) -> None:
    with get_db() as conn:
        conn.execute("DELETE FROM tickets WHERE customer_id = ?", (customer_id,))
        conn.execute("DELETE FROM memory_facts WHERE customer_id = ?", (customer_id,))


def add_ticket(ticket: Dict[str, Any]) -> None:
    with get_db() as conn:
        conn.execute(
            """
            INSERT INTO tickets (customer_id, date, issue_description, resolution, agent_notes)
            VALUES (:customer_id, :date, :issue_description, :resolution, :agent_notes)
            """,
            ticket,
        )


def add_memory_fact(customer_id: str, category: str, fact: str, source: str = "conversation") -> None:
    with get_db() as conn:
        conn.execute(
            """
            INSERT INTO memory_facts (customer_id, category, fact, source)
            VALUES (?, ?, ?, ?)
            """,
            (customer_id, category, fact, source),
        )


def update_customer_sentiment(customer_id: str, sentiment: str) -> None:
    with get_db() as conn:
        conn.execute(
            "UPDATE customers SET sentiment = ? WHERE id = ?",
            (sentiment, customer_id),
        )


def list_customers() -> List[Dict[str, Any]]:
    with get_db() as conn:
        rows = conn.execute("SELECT * FROM customers ORDER BY name").fetchall()
        return [dict(row) for row in rows]


def get_customer(customer_id: str) -> Optional[Dict[str, Any]]:
    with get_db() as conn:
        row = conn.execute("SELECT * FROM customers WHERE id = ?", (customer_id,)).fetchone()
        return dict(row) if row else None


def get_customer_tickets(customer_id: str) -> List[Dict[str, Any]]:
    with get_db() as conn:
        rows = conn.execute(
            "SELECT id, customer_id, date, issue_description, resolution, agent_notes FROM tickets WHERE customer_id = ? ORDER BY date DESC",
            (customer_id,),
        ).fetchall()
        return [dict(row) for row in rows]


def get_customer_facts(customer_id: str) -> List[Dict[str, Any]]:
    with get_db() as conn:
        rows = conn.execute(
            "SELECT id, category, fact, source, created_at FROM memory_facts WHERE customer_id = ? ORDER BY id DESC",
            (customer_id,),
        ).fetchall()
        return [dict(row) for row in rows]
