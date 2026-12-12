#!/usr/bin/env python3
"""Export the adjacent Winnipeg lead workbook to the website's JSON data file."""

from __future__ import annotations

import json
import re
from pathlib import Path

from openpyxl import load_workbook

PROJECT_ROOT = Path(__file__).resolve().parents[1]
SOURCE = PROJECT_ROOT.parent / "winnipeg_job_search_package" / "Job_Search" / "Winnipeg_Job_Search_Leads.xlsx"
DESTINATION = PROJECT_ROOT / "src" / "data" / "leads.json"


def worksheet_records(workbook, sheet_name: str) -> list[dict[str, object]]:
    worksheet = workbook[sheet_name]
    header = list(next(worksheet.iter_rows(min_row=1, max_row=1, values_only=True)))
    return [dict(zip(header, values)) for values in worksheet.iter_rows(min_row=2, values_only=True)]


def slug(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")


def split_employer_role(value: str) -> tuple[str, str]:
    parts = value.split(" — ", maxsplit=1)
    return parts[0], parts[1] if len(parts) == 2 else value


def export() -> dict[str, list[dict[str, object]]]:
    if not SOURCE.is_file():
        raise FileNotFoundError(
            f"Workbook not found at {SOURCE}. Place the supplied package beside this website project."
        )

    workbook = load_workbook(SOURCE, data_only=True, read_only=True)

    best_fit: list[dict[str, object]] = []
    for index, row in enumerate(worksheet_records(workbook, "Best-fit leads"), start=1):
        employer, role = split_employer_role(str(row["Employer and role"]))
        priority_parts = str(row["Priority / fit"]).split(" — ", maxsplit=1)
        best_fit.append(
            {
                "id": f"best-{index:02d}-{slug(str(row['Employer and role']))[:44]}",
                "priority": int(priority_parts[0]),
                "fitLabel": priority_parts[1] if len(priority_parts) == 2 else "Strong fit",
                "sector": row["Sector"],
                "employer": employer,
                "role": role,
                "employerRole": row["Employer and role"],
                "status": row["Status as checked"],
                "location": row["Location"],
                "requirements": row["Experience and key requirements"],
                "fit": row["Fit notes"],
                "url": row["Application / details link"],
            }
        )

    monitor: list[dict[str, object]] = []
    for index, row in enumerate(worksheet_records(workbook, "Monitor - verify"), start=1):
        employer, role = split_employer_role(str(row["Employer and role"]))
        monitor.append(
            {
                "id": f"monitor-{index:02d}-{slug(str(row['Employer and role']))[:44]}",
                "sector": row["Sector"],
                "employer": employer,
                "role": role,
                "employerRole": row["Employer and role"],
                "status": row["Status / caution"],
                "location": row["Location"],
                "requirements": row["Experience and key requirements"],
                "url": row["Application / details link"],
            }
        )

    locations: list[dict[str, object]] = []
    for index, row in enumerate(worksheet_records(workbook, "Citywide locations"), start=1):
        locations.append(
            {
                "id": f"location-{index:02d}-{slug(str(row['Employer']))[:24]}",
                "employer": row["Employer"],
                "sector": row["Sector"],
                "location": row["Location / neighbourhood"],
                "route": row["Application route / status"],
                "notes": row["Notes"],
                "url": row["Application / details URL"],
            }
        )

    data = {"bestFit": best_fit, "monitor": monitor, "locations": locations}
    for group, records in data.items():
        for record in records:
            if not record.get("url", "").startswith(("https://", "http://")):
                raise ValueError(f"Missing or invalid source URL in {group}: {record.get('id')}")

    DESTINATION.parent.mkdir(parents=True, exist_ok=True)
    DESTINATION.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return data


if __name__ == "__main__":
    result = export()
    total = sum(len(records) for records in result.values())
    print(
        f"Exported {len(result['bestFit'])} best-fit leads, "
        f"{len(result['monitor'])} verify-first leads, and "
        f"{len(result['locations'])} citywide locations ({total} total) to {DESTINATION}"
    )
