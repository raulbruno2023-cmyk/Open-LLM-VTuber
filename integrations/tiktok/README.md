# TikTok LIVE bridge para Open-LLM-VTuber

Integração independente. Não altera nem substitui o código principal do Open-LLM-VTuber.

## Fluxo

TikTok LIVE chat -> este conector -> WebSocket `/proxy-ws` -> fila do Open-LLM-VTuber -> LLM -> TTS -> frontend/avatar.

O avatar, a voz e a geração de respostas continuam sendo responsabilidade do Open-LLM-VTuber.

## Requisitos

- Open-LLM-VTuber instalado e funcionando.
- Node.js 20 ou superior.
- TikTok LIVE ativa para o teste real de comentários.
- Internet para o conector não oficial do TikTok.

## Habilitar o proxy

No arquivo `conf.yaml` da raiz do Open-LLM-VTuber, confirme em `system_config`:

```yaml
system_config:
  enable_proxy: true
```

Não substitua o restante da configuração. Se a chave já existir, altere apenas o valor. Reinicie o backend depois da alteração.

Na interface web do Open-LLM-VTuber, abra Settings > General e configure o WebSocket URL para:

```
ws://127.0.0.1:12393/proxy-ws
```

O frontend e o conector precisam usar o mesmo proxy.

## Instalar e configurar no Windows

1. Abra a pasta `integrations/tiktok`.
2. Execute `INICIAR.bat`. Na primeira execução ele cria o arquivo `.env`.
3. Informe o nome de usuário do TikTok em `TIKTOK_USERNAME`, sem @.
4. Salve o arquivo.
5. Inicie o backend e a interface do Open-LLM-VTuber.
6. Execute `INICIAR.bat` novamente.

## Teste sem LIVE

Com o backend do Open-LLM-VTuber ligado e o proxy habilitado, execute `TESTAR.bat`.

O conector envia uma mensagem fictícia ao proxy. A personagem deve processá-la e responder na interface. Esse teste verifica o caminho conector -> proxy -> IA, mas não testa a conexão com TikTok nem garante que o áudio do navegador esteja liberado.

## Teste real

1. Coloque a conta configurada ao vivo.
2. Execute `INICIAR.bat`.
3. Comente na LIVE usando outra conta.
4. Verifique se o terminal mostra `[CHAT]` e `[ENVIADO]`.
5. Confirme se a personagem respondeu e falou.

## Ajustes

- `MIN_INTERVAL_MS=7000`: intervalo mínimo entre comentários encaminhados. Aumente se a IA demorar.
- `IGNORE_CREATOR=true`: ignora comentários do próprio perfil.
- A fila é limitada a 40 mensagens para evitar atraso excessivo.
- `Ctrl+C` encerra o conector.

## Limitações e segurança

- O conector usa uma interface não oficial do TikTok e pode parar de funcionar se a plataforma mudar.
- O conector apenas lê comentários; não publica respostas no chat, não processa presentes e não modera mensagens.
- O texto dos espectadores é conteúdo não confiável. A instrução enviada ao modelo pede resposta breve, mas a proteção final também depende do prompt e das configurações do agente.
- Não coloque senhas, cookies, tokens ou chaves privadas no repositório. O arquivo `.env` não deve ser versionado.
- A dependência `tiktok-live-connector` é AGPL-3.0-only; confira os termos antes de redistribuir o pacote combinado.
- **Validação:** o código foi adicionado ao repositório, mas não foi executado em uma instalação Windows nem em uma LIVE real nesta sessão. Faça primeiro o teste fictício e confira os logs.

## Referências

- Open-LLM-VTuber live development: https://docs.llmvtuber.com/en/docs/development-guide/live-dev/
- Open-LLM-VTuber Bilibili live guide (configuração do proxy no frontend): https://docs.llmvtuber.com/en/docs/user-guide/live/bilibili/
- TikTok LIVE Connector: https://github.com/isaackogan/TikTokLive
