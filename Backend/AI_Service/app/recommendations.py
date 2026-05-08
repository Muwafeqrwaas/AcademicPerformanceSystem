"""Rule-based recommendations from the reference notebook."""

from __future__ import annotations

from typing import Any


def build_recommendations(row: dict[str, Any], is_borderline: bool) -> list[str]:
    recs: list[str] = []
    if is_borderline:
        recs.append(
            "Borderline cluster membership: schedule a short diagnostic interview "
            "to clarify learning barriers vs. transient stress."
        )
    if row.get("absences", 0) >= 8:
        recs.append(
            "Attendance alert: notify guardians and schedule a counselor meeting."
        )
    if row.get("Consistency", 0) >= 3.0:
        recs.append(
            "Unstable grades across periods: add weekly low-stakes checkpoints."
        )
    if row.get("Social_Risk", 0) >= 6:
        recs.append(
            "High social/weekend risk profile: assign a peer mentor and structured study blocks."
        )
    if row.get("Effort", 0) <= 0.5:
        recs.append(
            "Low study-time vs. failures ratio: consider mandatory after-school study support."
        )
    if not recs:
        recs.append("Schedule a general check-in to assess engagement and well-being.")
    return recs
