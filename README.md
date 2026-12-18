# QR Studio

Gerador de QR Code em português, com visual editorial e **100% client-side**: todo o processamento — montagem do conteúdo, prévia, logotipo e exportação — acontece no navegador de quem usa. Não há backend, login, analytics nem envio de dados.

## Funcionalidades

- **8 tipos de conteúdo**: Link (com normalização para `https://`), Texto, Wi-Fi (WPA/WEP/aberta, rede oculta e escape de caracteres especiais), PIX (BR Code estático com chave, nome, cidade, valor e descrição opcionais), E-mail (`mailto:` com assunto e corpo), Telefone (`tel:`), SMS (`SMSTO:`) e WhatsApp (link oficial `https://api.whatsapp.com/send/?phone=…&text=…&type=phone_number&app_absent=0`, com número + DDI e mensagem opcional pré-preenchida).
- **Aparência**:
  - 6 paletas prontas + cores personalizadas em HEX (3 ou 6 dígitos), com validação.
  - Verificador de contraste WCAG em tempo real (excelente / adequado / baixo / cores invertidas) e atalho “Usar preto e branco”.
  - 4 estilos de módulos (quadrado, arredondado, extra arredondado e pontos) e 3 estilos de cantos (quadrado, arredondado e pontos).
  - Correção de erros L / M / Q / H (padrão **Q**). Com logotipo, o nível **H** (30%) é obrigatório e aplicado automaticamente; ao remover o logotipo, a escolha anterior volta a valer.
  - Logotipo opcional em PNG, JPG ou WebP de até 2 MB: a imagem é recortada em “contain” sobre uma **placa branca arredondada**, preservando a proporção e o contraste.
- **Zona de silêncio automática**: margem externa de no mínimo 4 módulos calculada para cada resolução.
- **Prévia ao vivo** na própria página, sem flicker, atualizada enquanto você digita.
- **Exportação**:
  - PNG em 512, 1024 ou 2048 px.
  - SVG vetorial.
  - Nomes de arquivo seguros e padronizados (`qr-code-<tipo>-AAAAMMDD-HHMM.png|svg`), com estados de carregamento e erro.
  - Botões desativados enquanto não há conteúdo válido ou quando o conteúdo excede a capacidade do QR Code.
- **Acessibilidade**: labels associados, foco visível, navegação por teclado, `aria-live` para anúncios de download, `role="alert"` para erros e respeito a `prefers-reduced-motion`.
- **SEO em pt-BR**: `lang="pt-BR"`, metadados, Open Graph e Twitter Card.

## Privacidade

- Nenhum conteúdo, senha de Wi-Fi, chave PIX ou logotipo é enviado para servidores.
- Nada é gravado em `localStorage`, `sessionStorage` ou cookies — inclusive senhas de Wi-Fi, que ficam apenas no estado em memória da página.
- As bibliotecas (`qr-code-styling`, `qrcode-generator`) e as fontes Geist são servidas junto com a aplicação.

## Como rodar

Requisitos: Node.js 20+ (testado com Node 24) e npm.

```bash
npm install
npm run dev
```

Acesse <http://localhost:3000>.

Para produção:

```bash
npm run build
npm run start
```

## Scripts

| Script               | Descrição                                      |
| -------------------- | ---------------------------------------------- |
| `npm run dev`        | Servidor de desenvolvimento (Turbopack)        |
| `npm run build`      | Build de produção                              |
| `npm run start`      | Servidor de produção                           |
| `npm run lint`       | ESLint                                         |
| `npm run typecheck`  | TypeScript em modo estrito                    |
| `npm test`           | Testes unitários (Vitest)                      |
| `npm run test:e2e`   | Testes ponta a ponta (Playwright + jsQR)       |

Antes de rodar os testes E2E pela primeira vez:

```bash
npx playwright install chromium
npm run test:e2e
```

Os testes E2E usam o servidor de desenvolvimento na porta `3100` por padrão: sobem um automaticamente ou reutilizam um já ativo. Se você já estiver rodando `npm run dev` na porta `3000`, execute `PW_PORT=3000 npm run test:e2e` (no PowerShell: `$env:PW_PORT="3000"; npm run test:e2e`) para reaproveitá-lo sem conflito.

## Estrutura

```
app/
  globals.css          Tokens de design (Tailwind v4) e estilos base
  layout.tsx           Fontes Geist, metadados pt-BR e viewport
  page.tsx             Cabeçalho, hero, dicas e rodapé
  icon.svg             Favicon
components/
  qr-generator.tsx     Estado central e composição do workspace
  content-form.tsx     Formulários dos 8 tipos de conteúdo
  design-controls.tsx  Cores, contraste, estilos, correção e logotipo
  logo-uploader.tsx    Upload por seleção ou arrastar-e-soltar
  qr-preview.tsx       Prévia em canvas e exportação PNG/SVG
  ui/                  Cabeçalho de etapa e estilos compartilhados
lib/qr/
  types.ts             Tipos compartilhados
  content.ts           Regras de validação e montagem dos payloads
  pix.ts               BR Code do PIX: TLV, CRC16, chave, valor e descrição
  code.ts              UTF-8, modo, capacidade, margem e erros
  style.ts             Presets, HEX, contraste e opções do qr-code-styling
  image.ts             Validação e preparação do logotipo
  export.ts            Renderização do blob final, nomes e download
  *.test.ts            Testes unitários
e2e/
  generator.spec.ts    Fluxos completos em desktop e mobile
```

## Decisões técnicas

- **Next.js 16.5.3 (App Router)** com React 19, TypeScript estrito, Tailwind CSS 4 via `@tailwindcss/turbopack`. O template mantém `cacheComponents` e `partialPrefetching` habilitados.
- **UTF-8 correto**: o `qrcode-generator` (usado por baixo do `qr-code-styling`) trunca cada caractere em Latin-1. Para suportar acentos, emojis e quebras de linha, o payload é convertido em uma “byte string” (`TextEncoder` → um caractere por byte UTF-8) antes de ser entregue à biblioteca. O modo (Numeric / Alphanumeric / Byte) é detectado com as mesmas regras da biblioteca para calcular a capacidade.
- **Zona de silêncio**: `margem = ceil(tamanho × 4 / (módulos + 8))`, garantindo sobra externa de pelo menos 4 módulos após o arredondamento do tamanho do módulo. A prévia usa canvas de 1024 px exibido reduzido; cada exportação cria uma instância nova do `qr-code-styling` na resolução pedida.
- **Logotipo**: canvas 512×512 com placa branca arredondada e padding; `imageSize: 0.2` com correção H ocupa cerca de 24% da largura do QR e `hideBackgroundDots` evita módulos atrás da placa.
- **Estilo “Pontos”**: `roundSize: false` — pontos no tamanho cheio do módulo mantêm a leitura confiável (com o encolhimento automático, o leitor `jsQR` falhava em 1024 px).
- **Limites de texto**: Texto até 2500 caracteres, corpo de e-mail até 1500, mensagem de SMS até 480 e mensagem de WhatsApp até 500. Como o limite real depende do nível de correção e da codificação UTF-8, o aplicativo calcula a capacidade e explica o erro quando o conteúdo não cabe.
- **WhatsApp**: o número é normalizado para apenas dígitos (8 a 15, com DDI; ex.: `5585986667394`) e a mensagem entra codificada em `text`; sem mensagem, o link mantém `&text&`, igual ao formato gerado pelo próprio WhatsApp. Nenhum dado é enviado ao WhatsApp durante a geração — o link só é aberto quando alguém escaneia o QR Code.
- **PIX**: gera o BR Code **estático** no padrão EMV® QRCPS-MPM do Banco Central, em TLV (`ID` + tamanho em bytes + valor) e CRC-16/CCITT-FALSE (polinômio `0x1021`, inicial `0xFFFF`) calculado sobre tudo, inclusive o `6304` do próprio campo 63. A chave é detectada e normalizada: CPF/CNPJ sem máscara (com validação dos dígitos verificadores), e-mail e chave aleatória em minúsculas, telefone com `+55`. Nome (até 25) e cidade (até 15) viram ASCII maiúsculo sem acentos; o valor opcional é convertido para `123.45`; a descrição (campo 26-02) respeita o limite de 99 caracteres do campo 26, que diminui com chaves longas. O `txid` é `***` e o campo 01 é `11` (reutilizável). Nenhum dado é enviado a bancos ou ao DICT durante a geração.
- **Next.js em desenvolvimento**: use `http://localhost:3000` (ou `localhost:3100` nos testes). O servidor de desenvolvimento bloqueia recursos de HMR para origens diferentes de `localhost`.
- **Fora do escopo**: PIX dinâmico (cobrança com txid e confirmação via API do PSP), vCard, histórico/nuvem, encurtador de links e rastreio de leituras.

## Testes

- **Unitários (Vitest)** — 71 testes cobrindo normalização de URL e bloqueio de esquemas perigosos, payloads dos 8 tipos (incluindo escape de Wi-Fi, UTF-8, o link do WhatsApp com e sem mensagem, TLV, CRC16, chaves e valores do PIX), capacidade e modos do QR, margem de silêncio, HEX/contraste WCAG, presets, regras de logotipo e nomes de arquivo.
- **Ponta a ponta (Playwright + Chromium)** — 8 testes cobrindo estado inicial, geração de link com decodificação do PNG por `jsQR` (512 e 1024 px), zona de silêncio medida pixel a pixel, SVG vetorial, erros de validação, Wi-Fi com acentos/emoji/caracteres especiais, ausência de persistência e de requisições externas, payloads de e-mail/telefone/SMS/WhatsApp/texto, BR Code do PIX (referência com CRC 91D7, valor/descrição e erro de descrição longa), paletas/HEX/contraste/estilos, upload de logotipo com H forçado, exportação 2048 px com placa branca, erro de capacidade, remoção do logotipo e layout mobile sem rolagem horizontal.

## Limitações e boas práticas

- QR Codes muito densos (conteúdo longo) exigem módulos maiores na impressão; prefira textos curtos e links encurtados.
- Estilos decorativos (pontos, cantos em pontos, cores claras) reduzem a margem de leitura. Use o verificador de contraste e **teste sempre com a câmera do celular** no tamanho final, antes de imprimir.
- O logotipo cobre parte do código; por isso a correção H é obrigatória. Ainda assim, mantenha o QR Code impresso com pelo menos 2–3 cm.
- **PIX é estático**: o QR Code não confirma pagamentos, não controla uso único e não impede que o pagador altere o valor em alguns apps. A chave Pix fica visível para quem escanear (é inerente ao Pix) e o gerador valida apenas o formato — não consulta o DICT para saber se a chave está ativa. Teste o QR Code em dois ou três apps de banco antes de divulgar; para cobrança com valor travado e confirmação, gere uma cobrança dinâmica pela API Pix do seu banco ou PSP.
