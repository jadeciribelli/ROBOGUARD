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

Você pode ajudar adicionando um aviso público, revisando registros ou melhorando a documentação e o código. Comece pelo [guia de contribuição](CONTRIBUTING.md) ou [abra uma issue](https://github.com/jadeciribelli/ROBOGUARD/issues/new/choose).

Consulte também o [código de conduta](CODE_OF_CONDUCT.md) e a [política de segurança](SECURITY.md).
