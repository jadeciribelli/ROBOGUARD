# ROBOGUARD

Open-source robotics cybersecurity, threat intelligence and vulnerability database for a safer robotic future.

O catálogo inicial reúne avisos de segurança do eProsima Fast DDS, um middleware usado em sistemas ROS 2. Cada registro traz o CVE, o impacto, as versões afetadas, a ação recomendada e as fontes públicas. Compare a versão do componente instalada no seu sistema com as faixas publicadas.

## Usar o aplicativo

Instale Python 3.10 ou superior e Tesseract OCR com o idioma `eng`. Em distribuições Debian e Ubuntu, os pacotes são `tesseract-ocr` e `tesseract-ocr-eng`. Execute na raiz do repositório.

```sh
python3 app.py
```

Abra `http://localhost:3000`. Você pode enviar mídia, tirar uma foto ou gravar até 15 segundos sem áudio. A câmera requer permissão do navegador e uma página em `localhost` ou HTTPS. A leitura procura texto legível da etiqueta em uma foto ou em até três quadros de um vídeo. Confirme o modelo manualmente. Se o Tesseract estiver indisponível, o catálogo e a seleção manual continuam acessíveis.

Uma câmera térmica ou infravermelha pode ser usada para observação passiva se o sistema e o navegador a reconhecerem como fonte de vídeo, por exemplo uma câmera USB compatível com UVC. Depois de permitir a câmera, escolha a fonte no seletor. Para equipamentos que dependem de aplicativo próprio, exporte uma foto ou vídeo compatível e envie o arquivo. A prévia exibe o sinal fornecido pelo aparelho. A leitura de etiquetas requer texto legível na imagem.

Para consultar avisos, confirme o componente instalado no equipamento. A comparação opcional de versão usa faixas simples no formato `X.Y.Z`. O painel de resposta inclui uma lista copiável de ações de segurança e orienta operadores autorizados a consultar o procedimento oficial de parada do equipamento.

O botão **Modo de emergência** abre `/resposta`. Após uma visita em HTTPS ou em `localhost`, aguarde a indicação de disponibilidade offline. Com o cache ativo, o mesmo navegador pode abrir a página inicial ou `/resposta` sem conexão e acessar o checklist. O registro do incidente pode ser baixado como arquivo de texto, criado no aparelho. O texto só é mantido no formulário aberto ou no arquivo que você decidir baixar. A leitura de etiquetas e a consulta ao catálogo usam a conexão com a instância.

Em **Saídas e ponto de encontro**, cadastre a saída principal, a alternativa e o ponto de encontro indicados no plano do local. Esses dados ficam no navegador atual e podem ser consultados offline. Para apagar o plano, esvazie os campos e salve. A sinalização e as instruções locais orientam a saída durante o incidente.

O navegador envia somente os quadros de análise à instância. O servidor descarta os quadros depois da leitura e não chama serviços externos para analisá-los. A configuração padrão escuta em loopback. Use HTTPS e controle de acesso para hospedar o aplicativo para outras pessoas.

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
