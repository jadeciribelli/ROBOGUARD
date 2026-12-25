import argparse
import json
import re
from pathlib import Path
from urllib.parse import urlsplit


CATALOG_PATH = Path(__file__).resolve().parent / "data" / "advisories.json"
CVE_ID = re.compile(r"CVE-[0-9]{4}-[0-9]{4,}")
SEVERITIES = {"LOW", "MEDIUM", "HIGH", "CRITICAL", "UNKNOWN"}


def load_catalog(path: Path) -> list[dict]:
    records = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(records, list):
        raise ValueError("o catálogo deve ser uma lista JSON")

    ids = set()
    for position, record in enumerate(records, start=1):
        if not isinstance(record, dict):
            raise ValueError(f"registro {position} deve ser um objeto JSON")

        name = f"registro {position}"
        for field in ("id", "component", "severity", "summary", "mitigation"):
            value = record.get(field)
            if not isinstance(value, str) or not value.strip():
                raise ValueError(f"{name}: {field} deve ser um texto não vazio")

        cve = record["id"]
        if not CVE_ID.fullmatch(cve):
            raise ValueError(f"{name}: identificador CVE inválido ({cve})")
        if cve in ids:
            raise ValueError(f"{cve}: identificador duplicado")
        ids.add(cve)

        if record["severity"] not in SEVERITIES:
            raise ValueError(f"{cve}: severidade desconhecida ({record['severity']})")

        for field in ("affected_versions", "references"):
            values = record.get(field)
            if not isinstance(values, list) or not values:
                raise ValueError(f"{cve}: {field} deve ser uma lista não vazia")
            if any(not isinstance(value, str) or not value.strip() for value in values):
                raise ValueError(f"{cve}: {field} deve conter apenas textos não vazios")

        for reference in record["references"]:
            url = urlsplit(reference)
            if url.scheme != "https" or not url.hostname:
                raise ValueError(f"{cve}: referência deve ser uma URL HTTPS ({reference})")

        uncertain_versions = record.get("uncertain_versions", [])
        if not isinstance(uncertain_versions, list) or any(
            not isinstance(version, str) or not re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+", version)
            for version in uncertain_versions
        ):
            raise ValueError(f"{cve}: uncertain_versions deve listar versões no formato X.Y.Z")

    return records


def main() -> None:
    parser = argparse.ArgumentParser(description="Catálogo defensivo do RoboGuard")
    commands = parser.add_subparsers(dest="command", required=True)
    list_command = commands.add_parser("list", help="consulta os avisos")
    list_command.add_argument("--component", help="parte do nome do componente")
    list_command.add_argument("--cve", help="identificador CVE completo")
    list_command.add_argument("--json", action="store_true", help="imprime a lista em JSON")
    commands.add_parser("validate", help="valida os registros do catálogo")
    args = parser.parse_args()

    try:
        records = load_catalog(CATALOG_PATH)
    except (OSError, ValueError) as error:
        parser.exit(1, f"Erro em {CATALOG_PATH.name}: {error}\n")

    if args.command == "validate":
        print(f"Catálogo válido. Registros: {len(records)}.")
        return

    if args.component:
        term = args.component.casefold()
        records = [record for record in records if term in record["component"].casefold()]
    if args.cve:
        cve = args.cve.upper()
        records = [record for record in records if record["id"] == cve]

    if args.json:
        print(json.dumps(records, ensure_ascii=False, indent=2))
        return

    if not records:
        print("Nenhum aviso encontrado.")
        return

    for record in records:
        print(f"{record['id']} | {record['component']} | {record['severity']}")
        print(record["summary"])
        print("Versões afetadas: " + "; ".join(record["affected_versions"]))
        print("Ação recomendada: " + record["mitigation"])
        for url in record["references"]:
            print(f"  {url}")
        print()


if __name__ == "__main__":
    main()
