"""
Synthetic customer & ticket seed data for MemorySupport.

Can be run directly:
    python seed_data.py
Or triggered via POST /seed on the FastAPI server.
"""

import logging
from typing import Any, Dict, List

from dotenv import load_dotenv

load_dotenv()

from database import (
    add_memory_fact,
    add_ticket,
    clear_customer_tickets_and_facts,
    init_db,
    upsert_customer,
)
from hindsight_client_wrapper import MemoryClient

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

SYNTHETIC_CUSTOMERS: List[Dict[str, Any]] = [
    {
        "id": "cust_elena",
        "name": "Elena Rostova",
        "email": "elena@fintechpulse.io",
        "company": "FinTechPulse",
        "plan_tier": "Enterprise",
        "product_type": "Analytics & Webhook API",
        "environment_details": "Node.js 20 SDK v4.2, AWS us-east-1, SSO via Okta",
        "sentiment": "Concerned",
        "tickets": [
            {
                "date": "2026-11-18",
                "issue_description": "429 Too Many Requests errors on /v2/events/batch during end-of-day reconciliation",
                "resolution": "Enabled burst-queueing on SDK v4.2 and raised org rate limit to 2,500 req/min",
                "agent_notes": "Customer runs cron jobs at 00:00 UTC; prefers webhook batching over polling.",
            },
            {
                "date": "2026-12-02",
                "issue_description": "Okta SAML SSO login failing with 'Invalid Assertion Consumer Service URL' after domain migration",
                "resolution": "Updated ACS URL in Okta app settings to https://app.memorysupport.io/sso/acs/fintechpulse",
                "agent_notes": "Security team requires 24h notice before any certificate rotation.",
            },
        ],
    },
    {
        "id": "cust_marcus",
        "name": "Marcus Vance",
        "email": "marcus@cloudcart.co",
        "company": "CloudCart",
        "plan_tier": "Pro",
        "product_type": "Mobile & Web Checkout SDK",
        "environment_details": "React Native 0.74 (iOS 18 / Android 15), Stripe Connect integration",
        "sentiment": "Frustrated",
        "tickets": [
            {
                "date": "2026-11-10",
                "issue_description": "iOS mobile app login loop after OAuth2 PKCE redirect on Safari WebView",
                "resolution": "Switched redirect URI scheme to universal links and upgraded mobile-auth-sdk to 2.8.1",
                "agent_notes": "Marcus had to roll back a release because of this; sensitive to mobile auth regressions.",
            },
            {
                "date": "2026-11-29",
                "issue_description": "Duplicate invoice charge ($299) after upgrading from Starter to Pro mid-cycle",
                "resolution": "Issued prorated credit of $149.50 and fixed Stripe subscription schedule",
                "agent_notes": "Billing contact is finance@cloudcart.co; Marcus prefers immediate Slack/email confirmation.",
            },
            {
                "date": "2026-12-10",
                "issue_description": "Push notification webhook latency >15s on Android 15 devices",
                "resolution": "Migrated FCM payload to high-priority data messages",
                "agent_notes": "Resolved, but asked us to monitor p95 latency.",
            },
        ],
    },
    {
        "id": "cust_priya",
        "name": "Priya Nair",
        "email": "priya@devflow.ai",
        "company": "DevFlow AI",
        "plan_tier": "Pro",
        "product_type": "Data Pipeline & Export Engine",
        "environment_details": "Python 3.11 SDK, PostgreSQL 16 connector, EU-Central-1",
        "sentiment": "Neutral",
        "tickets": [
            {
                "date": "2026-11-22",
                "issue_description": "CSV export timing out (504 Gateway Timeout) for tables >500k rows",
                "resolution": "Switched customer to async /v2/exports/jobs endpoint with S3 presigned URLs",
                "agent_notes": "Priya automates nightly exports via Python script.",
            },
            {
                "date": "2026-12-05",
                "issue_description": "EU-Central-1 GDPR data residency toggle missing in workspace settings",
                "resolution": "Provisioned EU-pinned tenant flag on backend",
                "agent_notes": "Strict compliance requirement; never suggest US-region endpoints.",
            },
        ],
    },
    {
        "id": "cust_daniel",
        "name": "Daniel Kim",
        "email": "dkim@brighthealth.org",
        "company": "BrightHealth",
        "plan_tier": "Enterprise",
        "product_type": "HIPAA Audit & Reporting Suite",
        "environment_details": "Azure AD SSO, Windows 11 Enterprise, Chrome 131",
        "sentiment": "Satisfied",
        "tickets": [
            {
                "date": "2026-11-05",
                "issue_description": "Audit log PDF export missing timezone offset for EST/EDT timestamps",
                "resolution": "Enabled ISO-8601 UTC+offset formatting in organization reporting preferences",
                "agent_notes": "Compliance auditor reviews these monthly.",
            },
            {
                "date": "2026-12-01",
                "issue_description": "Role-based access control: 'Viewer' role unable to filter saved dashboards",
                "resolution": "Updated RBAC policy to allow read-only filter params for Viewer role",
                "agent_notes": "Very happy with fast turnaround.",
            },
        ],
    },
    {
        "id": "cust_sofia",
        "name": "Sofia Alvarez",
        "email": "sofia@pixelcraft.design",
        "company": "PixelCraft Studio",
        "plan_tier": "Free",
        "product_type": "Collaboration & Asset Sync",
        "environment_details": "macOS Sequoia, Figma Plugin v1.9, Chrome",
        "sentiment": "Neutral",
        "tickets": [
            {
                "date": "2026-11-28",
                "issue_description": "Free tier 5GB storage limit reached; asset sync failing silently in Figma plugin",
                "resolution": "Cleared orphaned draft versions (freed 1.8GB) and enabled storage warning banner",
                "agent_notes": "Considering upgrading to Pro if team grows next quarter.",
            },
            {
                "date": "2026-12-11",
                "issue_description": "Shared preview link returning 403 Forbidden for external client reviewers",
                "resolution": "Toggled 'Allow anonymous link view' in project share settings",
                "agent_notes": "Prefers step-by-step UI instructions.",
            },
        ],
    },
]


def seed_all(memory_client: MemoryClient) -> Dict[str, Any]:
    """Seed SQLite and Hindsight with all 5 synthetic customers and their tickets."""
    init_db()
    seeded_customers = []
    hindsight_results = []

    for cust in SYNTHETIC_CUSTOMERS:
        customer_record = {
            "id": cust["id"],
            "name": cust["name"],
            "email": cust["email"],
            "company": cust["company"],
            "plan_tier": cust["plan_tier"],
            "product_type": cust["product_type"],
            "environment_details": cust["environment_details"],
            "sentiment": cust["sentiment"],
        }
        upsert_customer(customer_record)
        clear_customer_tickets_and_facts(cust["id"])

        # Seed profile memory into Hindsight
        profile_memory = (
            f"Customer Profile: {cust['name']} ({cust['email']}) works at {cust['company']} "
            f"on the {cust['plan_tier']} plan using {cust['product_type']}. "
            f"Environment: {cust['environment_details']}. Current sentiment: {cust['sentiment']}."
        )
        res_profile = memory_client.retain(cust["id"], profile_memory)
        hindsight_results.append({"customer_id": cust["id"], "type": "profile", "result": res_profile})

        add_memory_fact(cust["id"], "environment", cust["environment_details"], source="seed")

        for ticket in cust["tickets"]:
            add_ticket(
                {
                    "customer_id": cust["id"],
                    "date": ticket["date"],
                    "issue_description": ticket["issue_description"],
                    "resolution": ticket["resolution"],
                    "agent_notes": ticket["agent_notes"],
                }
            )
            add_memory_fact(cust["id"], "past_issue", f"[{ticket['date']}] {ticket['issue_description']}", source="seed")
            add_memory_fact(cust["id"], "resolution", ticket["resolution"], source="seed")

            ticket_memory = (
                f"Past Support Ticket ({ticket['date']}) for {cust['name']} ({cust['company']}): "
                f"Issue: {ticket['issue_description']}. "
                f"Resolution that worked: {ticket['resolution']}. "
                f"Agent notes: {ticket['agent_notes']}"
            )
            res_ticket = memory_client.retain(cust["id"], ticket_memory)
            hindsight_results.append({"customer_id": cust["id"], "type": "ticket", "result": res_ticket})

        seeded_customers.append(cust["id"])

    return {
        "status": "seeded",
        "customers_seeded": len(seeded_customers),
        "customer_ids": seeded_customers,
        "hindsight_configured": memory_client.is_configured,
        "hindsight_operations": len(hindsight_results),
    }


if __name__ == "__main__":
    client = MemoryClient()
    summary = seed_all(client)
    logger.info("Seed complete: %s", summary)
    print(summary)
