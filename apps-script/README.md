# Formulário de contato (Google Apps Script)

O site é estático. Este script, publicado pela conta Gmail que deve receber as mensagens,
recebe o formulário e envia o e-mail para a própria conta. O endereço não fica no código.

## 1. Cloudflare Turnstile (antispam)

1. No painel da Cloudflare, abra **Turnstile** e crie um widget para `vitorialisboa.com`.
2. Guarde a **Site Key** (pública) e a **Secret Key** (secreta).

## 2. Publicar o script

Entre com a conta que vai **receber** as mensagens.

1. Acesse <https://script.google.com> e crie um projeto.
2. Em **Configurações do projeto**, marque a exibição do arquivo de manifesto `appsscript.json`.
3. Substitua o conteúdo de `Code.gs` e de `appsscript.json` pelos arquivos desta pasta.
4. Em **Configurações do projeto → Propriedades do script**, crie `TURNSTILE_SECRET` com a Secret Key.
5. No editor, selecione a função `testarEnvio`, clique em **Executar** e autorize o acesso.
6. Confira se o e-mail chegou **e se o celular notificou** (mensagens enviadas para si mesma podem não notificar).
7. Clique em **Implantar → Nova implantação → App da Web**: executar como **você**, acesso **qualquer pessoa**.
8. Copie o endereço que termina em `/exec`.

As mensagens chegam em `usuario+site@gmail.com`, na mesma caixa de entrada. Para separá-las,
crie no Gmail um filtro com **Para: `usuario+site@gmail.com`** e aplique uma etiqueta, por exemplo "Site".
Para mudar a etiqueta, edite `ETIQUETA_DESTINO` em `Code.gs`.

## 3. Ligar o site ao script

No GitHub: **Settings → Secrets and variables → Actions → Variables**, crie:

| Variável | Valor |
|----------|-------|
| `PUBLIC_FORM_ENDPOINT` | endereço `/exec` |
| `PUBLIC_TURNSTILE_SITE_KEY` | Site Key do Turnstile |

Os dois valores são públicos (aparecem no HTML). A publicação falha enquanto faltarem.

Para testar localmente, copie `.env.example` para `.env`, preencha e rode `npm run dev`.
Inclua `localhost` nos domínios do widget do Turnstile durante o teste e remova depois.

## Atualizar o script

Após editar o código: **Implantar → Gerenciar implantações → editar → Nova versão**.
Assim o endereço `/exec` não muda.

## Limites

- 100 destinatários por dia em contas Gmail gratuitas.
- O script aceita no máximo 20 envios por hora (`LIMITE_POR_HORA`).
- Ao mudar a lista de serviços do site, atualize `SERVICOS` em `Code.gs`.
