# ROBOGUARD

Open-source robotics cybersecurity, threat intelligence and vulnerability database for a safer robotic future.

O catálogo inicial reúne avisos de segurança do eProsima Fast DDS, um middleware usado em sistemas ROS 2. Cada registro traz o CVE, o impacto, as versões afetadas, a ação recomendada e as fontes públicas. Compare a versão do componente instalada no seu sistema com as faixas publicadas.

## Consultar o catálogo

Leia o [catálogo no GitHub](data/advisories.json) ou execute os comandos abaixo na raiz do repositório com Python 3.10 ou superior.

```sh
python3 catalog.py list
python3 catalog.py list --component 'Fast DDS'
python3 catalog.py list --cve CVE-2024-28231 --json
```

O filtro por componente aceita parte do nome. Quando usados juntos, os filtros precisam corresponder ao mesmo registro. Sem resultados, a opção `--json` retorna `[]`.

## Contribuir

Para propor um aviso, adicione um registro em `data/advisories.json`. Use um CVE publicado e cite a fonte oficial das versões afetadas e da correção. Descreva o impacto e a ação recomendada em português e mantenha as faixas de versões conforme a fonte. Para avisos sem versão afetada ou correção confirmada, registre essa informação explicitamente no campo correspondente.

```sh
python3 catalog.py validate
```

O GitHub Actions executa essa validação em pull requests e em envios à branch `main`.
