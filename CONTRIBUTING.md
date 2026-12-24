# Contribuindo com o RoboGuard

Você pode contribuir com um aviso público de segurança, uma correção no catálogo, melhorias na documentação ou mudanças no código. Relatos e contribuições podem ser enviados em português ou inglês. Os resumos do catálogo são mantidos em português.

## Preparar um pull request

1. Consulte as [issues](https://github.com/jadeciribelli/ROBOGUARD/issues) e os [pull requests abertos](https://github.com/jadeciribelli/ROBOGUARD/pulls). Para sugerir uma mudança maior ou pedir ajuda, [abra uma issue](https://github.com/jadeciribelli/ROBOGUARD/issues/new/choose).
2. Crie um fork do repositório e trabalhe em uma branch a partir de `main`.
3. Execute a validação abaixo na raiz do repositório com Python 3.10 ou superior. Se alterou o código, teste o comportamento afetado.
4. Abra um pull request para `main`. Explique o que mudou, como conferiu a alteração e inclua links para as fontes ou para a issue relacionada, quando houver.

```sh
python3 catalog.py validate
```

O GitHub Actions roda a mesma validação no pull request. Para encontrar uma primeira tarefa, consulte as [issues para iniciantes](https://github.com/jadeciribelli/ROBOGUARD/labels/good%20first%20issue).

## Adicionar ou corrigir um aviso

1. Procure pelo CVE com `python3 catalog.py list --cve CVE-AAAA-NNNN`, substituindo o exemplo pelo identificador publicado. Se já houver um registro, atualize a entrada existente.
2. Edite [data/advisories.json](data/advisories.json). Use o nome do componente e as faixas afetadas conforme a fonte oficial. Se as fontes divergirem ou uma informação ainda estiver em aberto, registre isso explicitamente.
3. Escreva um resumo do impacto e uma orientação de atualização ou mitigação em português. Cite o aviso do fornecedor ou do CERT e o registro CVE. Use `UNKNOWN` quando a severidade ainda estiver em aberto.
4. Rode a validação e confira o resultado da consulta pelo CVE antes de abrir o pull request.

Ao contribuir, siga o [código de conduta](CODE_OF_CONDUCT.md). Para suspeitas de falhas inéditas e informações sensíveis, consulte a [política de segurança](SECURITY.md).
