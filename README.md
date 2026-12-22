# AdibDex

O AdibDex é uma Pokédex web independente para consultar Pokémon, formas alternativas e dados dos jogos. O catálogo reúne **1.025 espécies da Pokédex Nacional**, além de formas regionais, Mega/Primal e Gigantamax. A interface abre em português do Brasil ou em inglês, conforme o idioma do navegador.

**Site oficial:** [adibdex.com](https://adibdex.com/) · **Sitemap:** [sitemap.xml](https://adibdex.com/sitemap.xml)

## O que o site oferece

| Página           | URL de exemplo       | O que consultar                                                                                          |
| ---------------- | -------------------- | -------------------------------------------------------------------------------------------------------- |
| Início           | `/`                  | Acesso aos catálogos, novidades e datas dos dados                                                        |
| Pokédex Nacional | `/national/`         | Espécies nacionais e formas regionais, com modo paginado ou lista completa                               |
| Regiões          | `/generation/1/`     | Catálogos por região. O identificador da rota é definido internamente                                    |
| Formas regionais | `/regional-forms/`   | Variações regionais registradas no catálogo                                                              |
| Mega e Primal    | `/mega/`             | Formas Mega e reversões Primal                                                                           |
| Gigantamax       | `/gmax/`             | Formas com registros Gigantamax                                                                          |
| Ficha individual | `/pokemon/25/`       | Tipos, atributos, habilidades, formas, evoluções, ataques e encontros, conforme disponibilidade na fonte |
| Página 404       | Endereço inexistente | Tela de recuperação para URLs fora do catálogo                                                           |

A busca aceita nome, número, habilidade — inclusive oculta — ou ataque aprendido. Habilidades e ataques são pesquisados pelos nomes oficiais em inglês da PokeAPI, como `Solar Power`, `Surf` e `Thunderbolt`. A busca normaliza maiúsculas, acentos, espaços e hífens. Com **Todos os jogos**, os ataques podem vir de versões e métodos diferentes. Selecione um **Jogo** para restringir os resultados ao conjunto de aprendizados daquela versão. As etiquetas de jogos correspondem a cada ataque encontrado, e formas sem registros de ataques permanecem com a lista vazia.

O catálogo salva busca, filtros, página e rolagem na sessão. Ao abrir uma ficha pela lista, a navegação exibe o anterior e o próximo dentro do conjunto filtrado. O botão **Lista** mantém a origem mesmo após a navegação pelo sumário. Na evolução, os ramos preservam a relação entre espécies e suas condições. Mega/Primal e Gigantamax aparecem vinculados à espécie correspondente. Para o filtro de estágio evolutivo, os registros sem classificação entram em **Básico**.

## Arquitetura

O projeto é um frontend estático. **React 18 e TypeScript** implementam a interface, **Vite** monta os arquivos de distribuição, **React Router** carrega as páginas sob demanda e **TanStack Query** coordena consultas e cache. **Tailwind CSS, Radix UI e CSS do projeto** compõem a interface. **Zod** valida os dados recebidos. O site roda sem servidor de aplicação próprio, banco de dados, autenticação ou segredo de produção no código.

```mermaid
flowchart TD
    CSV["CSV da PokeAPI"] --> JSON["Catálogo JSON versionado"]
    JSON --> Build["Build Vite e geração do HTML"]
    Build --> Pages["Cloudflare Pages"]
    Pages --> Browser["Navegador em adibdex.com"]
    Browser --> Catalog["Busca, filtros e paginação no catálogo"]
    Browser --> Detail["Fichas consultadas sob demanda"]
    Detail --> API["PokeAPI e sprites"]
```

| Caminho                                                                               | Responsabilidade                                                             |
| ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| [`src/App.tsx`](src/App.tsx) e [`src/pages/`](src/pages/)                             | Roteamento, carregamento sob demanda e composição de cada página             |
| [`src/components/`](src/components/)                                                  | Controles, cartões, paginação, filtros, quadro evolutivo e layout da Pokédex |
| [`src/features/catalog/`](src/features/catalog/)                                      | Estado das listas, busca, filtros, ordenação e navegação                     |
| [`src/features/evolution/`](src/features/evolution/)                                  | Montagem da árvore evolutiva a partir dos vínculos entre espécies            |
| [`src/lib/pokeapi/`](src/lib/pokeapi/)                                                | Transporte, validação das respostas e adaptação dos recursos da PokeAPI      |
| [`src/lib/pokemon/`](src/lib/pokemon/)                                                | Tipos, regiões, limites do catálogo e classificações editoriais              |
| [`src/lib/version.ts`](src/lib/version.ts)                                            | Versão exibida no rodapé e histórico de novidades                            |
| [`scripts/`](scripts/) e [`public/`](public/)                                         | Geração e auditoria de dados e SEO, arquivos estáticos e regras do host      |
| [`src/test/`](src/test/), [`e2e/`](e2e/) e [`.github/workflows/`](.github/workflows/) | Testes unitários, integração, testes de navegador e automação do GitHub      |

**Listagens.** O navegador usa [`public/data/catalog.json`](public/data/catalog.json), um snapshot compacto versionado junto ao código. O arquivo reúne IDs, formas, tipos, atributos, habilidades e ataques com grupos de jogos. As operações de busca, filtro e ordenação acontecem em memória, sem uma chamada HTTP por Pokémon. A digitação tem prioridade sobre o recálculo dos resultados para reduzir o trabalho no caminho da interação.

**Fichas e imagens.** Detalhes, encontros, habilidades, ataques e evolução são consultados sob demanda. O cliente compartilhado valida a resposta, limita concorrência, aplica timeout e reutiliza requisições em andamento. A PokeAPI fornece os dados, e o repositório de sprites fornece as imagens. Uma falha nesses serviços pode limitar as fichas ou imagens enquanto as listagens seguem usando o catálogo do site.

**Idioma e versão.** O código escolhe português para navegadores configurados em português e inglês para os demais. Textos atribuídos aos jogos dependem dos idiomas retornados pela fonte. A versão da aplicação, a data de geração do snapshot e a data da revisão da PokeAPI são informações distintas.

## Executar e validar

Use Node.js **24.18.0**, conforme [`.nvmrc`](.nvmrc), e npm **11.16.0**, conforme [`package.json`](package.json). O projeto usa `package-lock.json` e roda localmente sem variáveis de ambiente obrigatórias.

```sh
npm ci
npm run dev
```

Abra [127.0.0.1:8080](http://127.0.0.1:8080). Detalhes e imagens usam serviços externos e precisam de acesso à internet.

```sh
npm run typecheck
npm run lint
npm run format:check
npm run test:coverage
npm run build
npx --no-install playwright install chromium
npm run test:e2e
```

O Playwright inicia o preview do build na porta 8080. Encerre o servidor de desenvolvimento antes dos E2E e gere um novo build depois de alterações. O Vitest cobre regras de dados e estado. O Playwright cobre busca, filtros, paginação, navegação, recuperação de erros e layout em diferentes tamanhos de tela, com dependências externas simuladas. Os relatórios ficam em `coverage/` e `playwright-report/`. O GitHub Actions executa essas verificações e mantém uma auditoria de dependências separada.

## Dados e manutenção

| Comando                 | O que faz                                                                                                       |
| ----------------------- | --------------------------------------------------------------------------------------------------------------- |
| `npm run data:generate` | Regenera o snapshot a partir da revisão fixa definida no script, ou do SHA informado em `POKEAPI_DATA_REVISION` |
| `npm run data:update`   | Resolve uma revisão recente da PokeAPI e regenera o snapshot inteiro a partir dela                              |
| `npm run api:check`     | Faz verificações diretas contra a PokeAPI                                                                       |
| `npm run seo:generate`  | Regenera a cópia versionada do sitemap em `public/`                                                             |
| `npm run build`         | Compila a aplicação e gera HTML e sitemap de produção em `dist/`                                                |
| `npm run seo:audit`     | Confere sitemap, favicon e HTML das URLs publicadas                                                             |

Para atualizar dados, rode o gerador, revise a revisão de origem e as mudanças no catálogo, execute os testes e faça o build antes de publicar. O build e a CI normal trabalham com o snapshot versionado. Para adicionar uma geração, revise o limite nacional, os intervalos das regiões e os IDs atuais das rotas antes de regenerar o catálogo. O [guia de arquitetura](docs/architecture.md) detalha o processo e as regras dos dados.

## Cloudflare Pages e domínio

**Produção:** `https://adibdex.com`. O Cloudflare Pages publica a distribuição estática a partir da integração com o repositório GitHub. A produção acompanha `main`, e builds de outras branches podem gerar previews. O GitHub Actions reporta a qualidade do código, enquanto o check **Cloudflare Pages** reporta o build e a publicação do commit.

| Configuração                               | Valor ou local                                                                  |
| ------------------------------------------ | ------------------------------------------------------------------------------- |
| Branch de produção                         | `main`                                                                          |
| Comando de build                           | `npm run build`                                                                 |
| Diretório de saída                         | `dist`                                                                          |
| Versão de referência do Node               | [`.nvmrc`](.nvmrc)                                                              |
| Domínio oficial e canônico                 | `adibdex.com`                                                                   |
| Domínio, certificado, DNS e regras de zona | Painel do Cloudflare                                                            |
| Cabeçalhos e regras incluídos no build     | [`public/_headers`](public/_headers) e [`public/_redirects`](public/_redirects) |

No painel do Cloudflare, confira a associação de `adibdex.com` ao projeto Pages, os registros DNS e o status do certificado HTTPS. Se houver um redirecionamento de `www` para o domínio oficial, confirme que ele preserva o caminho e a consulta. Os hosts antigos do Lovable e do Netlify são tratados por [`public/redirect.js`](public/redirect.js) quando servem a aplicação. Esse redirecionamento roda no navegador. O site antigo no Netlify (`adibdex.netlify.app`) usa o [`netlify.toml`](netlify.toml): não gera mais a aplicação e responde 301 para `https://adibdex.com`, preservando o caminho e a consulta. O Cloudflare Pages ignora esse arquivo. Regras HTTP ou DNS configuradas fora do repositório devem ser conferidas no painel.

O build entrega HTML para as rotas válidas e uma página `404.html` para caminhos inexistentes. Os arquivos com hash em `/assets/` têm cache longo. O snapshot estático em `/data/` tem cache mais curto. A política de segurança de conteúdo (CSP) está no arquivo de cabeçalhos. Valide respostas, redirecionamentos e cabeçalhos no host publicado, pois o preview do Vite tem comportamento próprio.

O HTML também inclui a configuração de Cloudflare Web Analytics e a referência ao Google AdSense. O [`ads.txt`](public/ads.txt) é publicado como arquivo estático. Na revisão de qualquer integração, confira a configuração no painel e a compatibilidade dos scripts com a CSP entregue pelo host.

Após um merge, confira a publicação em **Workers & Pages → projeto → Deployments** e abra a home, `/national/`, uma região, uma ficha e uma URL inexistente. Para investigar regressão de deploy, compare o SHA publicado com o último build válido e consulte os logs. [Documentação da integração Git do Pages](https://developers.cloudflare.com/pages/configuration/git-integration/).

## SEO e Google Search Console

**Geração do HTML.** O [gerador de páginas](scripts/generate-metadata-pages.mjs) produz HTML inicial com títulos, descrições, links internos, canônicas, dados estruturados e metadados de compartilhamento. Assim, catálogos e fichas têm conteúdo inicial disponível antes da execução do React. O mesmo conjunto de rotas alimenta o sitemap. O build verifica a validade do HTML, do favicon declarado no `<head>` e das canônicas. A convenção de produção usa HTTPS, o domínio sem `www` e barra final nas rotas internas.

**Sitemap e rastreamento.** O [`robots.txt`](public/robots.txt) permite rastreamento e referencia o [sitemap de produção](https://adibdex.com/sitemap.xml). Com o snapshot atual, o build gera **1.241 URLs canônicas** (1.234 páginas com HTML gerado no build, como Sobre e Privacidade, mais 7 páginas do Team Builder e dos jogos, servidas pelas Cloudflare Functions). Essa contagem representa páginas publicáveis, não a quantidade já indexada pelo Google. Âncoras do sumário, como `#ataques`, são seções da mesma ficha.

**Favicon.** A home declara [`/adibdex-icon-v2.ico`](https://adibdex.com/adibdex-icon-v2.ico) no `<head>`, e o arquivo anterior permanece disponível. Depois de uma alteração, confira se a home publicada referencia o arquivo certo, se o endereço devolve o ICO diretamente com HTTP 200 e se as regras do host permitem o rastreamento. Mantenha a URL estável e use a Inspeção de URL da home para testar a publicação e solicitar novo rastreamento quando necessário. A exibição nos resultados depende do Google. [Orientações oficiais sobre favicons](https://developers.google.com/search/docs/appearance/favicon-in-search?hl=pt-br).

**Tela de início do celular.** O [`manifest.webmanifest`](public/manifest.webmanifest) e os ícones de [`public/icons/`](public/icons/) dão nome e ícone ao atalho e fazem o site abrir em tela cheia. Não há service worker, então o site continua precisando de internet e sempre abre a versão publicada. Os ícones saem de `node scripts/generate-app-icons.mjs`.

### Rotina de publicação e indexação

1. No [Google Search Console](https://search.google.com/search-console), selecione a propriedade de domínio `adibdex.com`. Para habilitar a propriedade, use o TXT de verificação fornecido pelo Google no DNS autoritativo.
2. Em **Sitemaps**, confira o processamento, a data da última leitura e a quantidade descoberta para `https://adibdex.com/sitemap.xml`. Use a Inspeção de URL com o endereço canônico, incluindo a barra final das rotas internas.
3. Compare **Índice do Google** com **Teste em tempo real**. O primeiro reflete o último estado conhecido pelo Google. O segundo verifica a versão publicada e ajuda a confirmar correções antes de pedir novo rastreamento.
4. Solicite indexação de URLs prioritárias após mudanças relevantes, como a home após alterar o favicon. O sitemap é o mecanismo de descoberta em lote. Para problemas corrigidos, valide os exemplos na versão publicada antes de acionar **Validar a correção**.

| Situação no Search Console  | O que conferir                                                                                                                                                 |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Detectada, mas não indexada | Presença no sitemap e nos links internos. O Google ainda não rastreou a URL para indexação                                                                     |
| Rastreada, mas não indexada | Resultado do teste ao vivo, conteúdo inicial, canônica declarada e canônica escolhida pelo Google                                                              |
| Página com redirecionamento | Se é uma variante esperada e se aponta para a URL oficial, que deve aparecer no sitemap                                                                        |
| Soft 404                    | Compare o rastreamento registrado com a resposta atual. Uma ficha válida deve responder com conteúdo próprio e HTTP 200. Um endereço ausente deve retornar 404 |

```sh
npm run seo:audit
npm run seo:audit -- https://endereco-do-preview.pages.dev --preview
```

A auditoria verifica o sitemap e a resposta HTTP, HTML e metadados das rotas publicadas, além do favicon. O modo preview permite o cabeçalho de não indexação do host de teste e continua verificando as canônicas de produção. Já o relatório de **Core Web Vitals** do Search Console acompanha a experiência de visitantes reais. Um build aprovado e testes de navegação verificam funcionamento, enquanto métricas como INP e LCP dependem de medição em campo.

### Prévia do link compartilhado

Ao compartilhar `adibdex.com` no WhatsApp, Discord ou X, a prévia mostra a última novidade grande do site (título, texto e imagem em `LINK_PREVIEW`, no arquivo `src/lib/link-preview.ts`). Só a home e a página da própria novidade usam essa imagem; as outras páginas mantêm a delas, e o título e a descrição que aparecem na busca do Google não mudam. Quando sair uma funcionalidade grande, atualize a entrada com um nome de imagem novo (os aplicativos guardam a imagem antiga pelo endereço) e gere a imagem com `npm run preview:image`.

## Referências do projeto

- [Arquitetura e atualização do catálogo](docs/architecture.md)
- [Publicação e verificações de produção](docs/production.md)
- [Segurança de dependências](docs/dependency-security.md)
- [PokeAPI](https://pokeapi.co/) · [Dados de origem](https://github.com/PokeAPI/pokeapi) · [Sprites](https://github.com/PokeAPI/sprites)

Pokémon e seus nomes, personagens e marcas pertencem aos respectivos titulares. O AdibDex é um projeto independente.
